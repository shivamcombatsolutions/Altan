import {
  Suspense,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { RefObject } from "react";
import { flushSync } from "react-dom";
import { Canvas, useThree } from "@react-three/fiber";
import {
  Grid,
  Html,
  Line,
  OrbitControls,
  PerspectiveCamera,
  useGLTF,
} from "@react-three/drei";
import { Box3, Euler, Vector3 } from "three";
import * as THREE from "three";
import { Download, Maximize2, Minimize2, Ruler } from "lucide-react";
import type { PipePlacement, PipePlacementSide } from "../context/DataContext";

// Physical module footprint in metres (from tank-design-calculations.ts)
const MODULE_LEN_M = 3.602; // X axis (column direction)
const MODULE_WID_M = 2.402; // Z axis (row direction)

const HEIGHTS_MM = [
  700, 800, 900, 1000, 1100, 1200, 1300, 1400, 1500, 1600, 1700, 1800, 1900,
  2000, 2100, 2200, 2300, 2400, 2500, 2600, 2700, 2800, 2900, 3000,
];

const DEFAULT_PIPE_DIAMETER_MM = 150;
const PLACEMENT_SPACING_METERS = 1.5;
const PLACEMENT_SLOT_TOLERANCE_METERS = 0.08;

function nearestHeightMm(heightM: number): number {
  const mm = Math.round(Math.max(0.7, Math.min(3.0, heightM)) * 1000);
  return HEIGHTS_MM.reduce((best, h) =>
    Math.abs(h - mm) < Math.abs(best - mm) ? h : best,
  );
}

function clamp(value: number, min: number, max: number): number {
  if (min > max) return value;
  return Math.min(max, Math.max(min, value));
}

function snapToColumnCenter(offsetMeters: number, spX: number): number {
  if (spX <= 0) return offsetMeters;
  return Math.round(offsetMeters / spX) * spX;
}

function snapToRowCenter(offsetMeters: number, spZ: number): number {
  if (spZ <= 0) return offsetMeters;
  return Math.round(offsetMeters / spZ) * spZ;
}

function nearestValidColumn(
  col: number,
  selectedCells: number[],
  gridColumns: number,
): number {
  if (selectedCells.length === 0) return col;
  const validCols = new Set(selectedCells.map((idx) => idx % gridColumns));
  if (validCols.has(col)) return col;
  let best = col;
  let bestDist = Infinity;
  for (const c of validCols) {
    const dist = Math.abs(c - col);
    if (dist < bestDist) { bestDist = dist; best = c; }
  }
  return best;
}

function nearestValidRow(
  row: number,
  selectedCells: number[],
  gridColumns: number,
): number {
  if (selectedCells.length === 0) return row;
  const validRows = new Set(selectedCells.map((idx) => Math.floor(idx / gridColumns)));
  if (validRows.has(row)) return row;
  let best = row;
  let bestDist = Infinity;
  for (const r of validRows) {
    const dist = Math.abs(r - row);
    if (dist < bestDist) { bestDist = dist; best = r; }
  }
  return best;
}

function nearestValidCell(
  col: number,
  row: number,
  selectedCells: number[],
  gridColumns: number,
): { col: number; row: number } {
  if (selectedCells.length === 0) return { col, row };
  const selSet = new Set(selectedCells);
  if (selSet.has(row * gridColumns + col)) return { col, row };
  let best = { col, row };
  let bestDist = Infinity;
  for (const idx of selectedCells) {
    const c = idx % gridColumns;
    const r = Math.floor(idx / gridColumns);
    const dist = Math.hypot(c - col, r - row);
    if (dist < bestDist) { bestDist = dist; best = { col: c, row: r }; }
  }
  return best;
}

const INLET_MODEL_PATH = "/models/inlet.glb";
const MANHOLE_RECTANGULAR_MODEL_PATH = "/models/rectangular-PIT900x900.glb";
const PIPE_TARGET_SIZE = 2.2;
const INLET_PREP_ROTATION: [number, number, number] = [0, Math.PI / 2, 0];
const MANHOLE_PREP_ROTATION: [number, number, number] = [0, 0, 0];

type PipeGlbAsset = {
  scene: THREE.Group;
  scale: number;
  offset: [number, number, number];
  width: number;
  height: number;
  depth: number;
};

function usePrepareGlb(
  scene: THREE.Group,
  targetSize: number,
  rotation: [number, number, number],
): PipeGlbAsset {
  return useMemo(() => {
    const cloned = scene.clone(true);
    cloned.rotation.copy(new Euler(...rotation));
    cloned.updateMatrixWorld(true);
    const bounds = new Box3().setFromObject(cloned);
    const size = new Vector3();
    const center = new Vector3();
    bounds.getSize(size);
    bounds.getCenter(center);
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const scale = targetSize / maxDim;
    const anchorY = -bounds.min.y * scale;
    return {
      scene: cloned,
      scale,
      offset: [-center.x * scale, anchorY, -center.z * scale] as [number, number, number],
      width: size.x * scale,
      height: size.y * scale,
      depth: size.z * scale,
    };
  }, [scene, targetSize, rotation]);
}

// All models exported Z-up from CAD — rotate -90° on X to stand upright (Y-up)
const MODEL_ROTATION = new Euler(-Math.PI / 2, 0, 0);

function modelUrl(heightMm: number, type: "BLL" | "EW" | "LW" | "SW"): string {
  const folder = `${heightMm} ${heightMm === 2200 ? "INETRNAL" : "INTERNAL"} COMPONENTS`;
  return `/megavault-models/${encodeURIComponent(folder)}/${encodeURIComponent(`${heightMm} INT ${type}.glb`)}`;
}

type PreparedModel = {
  originalScene: THREE.Group;
  scale: number;
  offset: [number, number, number];
  footprintX: number;
  footprintZ: number;
};

function usePrepareScene(scene: THREE.Group, heightMm: number): PreparedModel {
  return useMemo(() => {
    const probe = scene.clone(true);
    probe.rotation.copy(MODEL_ROTATION);
    probe.updateMatrixWorld(true);

    const bounds = new Box3().setFromObject(probe);
    
    const size = new Vector3();
    const center = new Vector3();
    bounds.getSize(size);
    bounds.getCenter(center);

    const targetH = heightMm / 1000;
    const scale = size.y > 0 ? targetH / size.y : 1;

    return {
      originalScene: scene,
      scale,
      offset: [
        -center.x * scale,
        -bounds.min.y * scale,
        -center.z * scale,
      ] as [number, number, number],
      footprintX: size.x * scale,
      footprintZ: size.z * scale,
    };
  }, [scene, heightMm]);
}

function applyColor(
  obj: THREE.Object3D,
  color: string,
  topOpacity = 1,
  baseOpacity = 1,
) {
  const totalBounds = new Box3().setFromObject(obj);
  const modelHeight = totalBounds.max.y - totalBounds.min.y;
  const topThresholdY = totalBounds.max.y - modelHeight * 0.12;

  obj.traverse((child) => {
    if (!(child as THREE.Mesh).isMesh) return;
    const mesh = child as THREE.Mesh;
    const meshBounds = new Box3().setFromObject(mesh);

    const isTopCap = meshBounds.min.y >= topThresholdY;
    const opacity = isTopCap ? topOpacity : baseOpacity;

    const base = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    const mat = (base as THREE.Material).clone() as THREE.MeshStandardMaterial;
    mat.color = new THREE.Color(color);
    mat.roughness = 0.65;
    mat.metalness = 0.1;
    mat.transparent = opacity < 1;
    mat.opacity = opacity;
    if (opacity < 1) {
      mat.side = THREE.DoubleSide;
      mat.depthWrite = false;
    }
    mesh.material = mat;
  });
}

// ─── Fullscreen helpers ───────────────────────────────────────────────────────

function resetPageHorizontalScroll() {
  const el = document.scrollingElement;
  el?.scrollTo({ top: el.scrollTop, left: 0 });
  document.documentElement.scrollLeft = 0;
  document.body.scrollLeft = 0;
  window.scrollTo({ top: window.scrollY, left: 0, behavior: "auto" });
}

function dispatchViewportResize() {
  window.dispatchEvent(new Event("resize"));
}

function syncPageLayoutAfterFullscreenToggle() {
  resetPageHorizontalScroll();
  dispatchViewportResize();
  requestAnimationFrame(() => {
    resetPageHorizontalScroll();
    dispatchViewportResize();
  });
}

// ─── Dimension label components ───────────────────────────────────────────────

function DimensionLabel({
  position,
  label,
}: {
  position: [number, number, number];
  label: string;
}) {
  return (
    <Html
      position={position}
      center
      distanceFactor={15}
      zIndexRange={[100, 0]}
      style={{ pointerEvents: "none" }}
    >
      <div
        style={{
          background: "rgba(255,255,255,0.96)",
          border: "1px solid #0B5CFF",
          borderRadius: 6,
          color: "#0B5CFF",
          fontSize: 11,
          fontWeight: 700,
          padding: "4px 8px",
          whiteSpace: "nowrap",
          boxShadow: "0 4px 12px rgba(11,92,255,0.12)",
        }}
      >
        {label}
      </div>
    </Html>
  );
}

function DimensionCallout({
  from,
  to,
  label,
}: {
  from: [number, number, number];
  to: [number, number, number];
  label: string;
}) {
  return (
    <>
      <Line points={[from, to]} color="#1F2937" lineWidth={1.5} />
      <DimensionLabel position={to} label={label} />
    </>
  );
}

// ─── Screenshot capture (must be inside Canvas) ───────────────────────────────

type ScreenshotCaptureRef = { capture: () => string | null };

function ScreenshotCapture({
  captureRef,
}: {
  captureRef: React.RefObject<ScreenshotCaptureRef | null>;
}) {
  const { gl, scene, camera } = useThree();
  useImperativeHandle(captureRef, () => ({
    capture: () => {
      gl.render(scene, camera);
      return gl.domElement.toDataURL("image/png");
    },
  }));
  return null;
}

// ─── Canvas resize sync (must be inside Canvas) ───────────────────────────────

function ImmediateCanvasResize({
  targetRef,
  trigger,
}: {
  targetRef: RefObject<HTMLDivElement | null>;
  trigger: boolean;
}) {
  const setSize = useThree((state) => state.setSize);
  const invalidate = useThree((state) => state.invalidate);

  useLayoutEffect(() => {
    const target = targetRef.current;
    if (!target) return undefined;
    let frameId: number | undefined;
    const syncSize = () => {
      const bounds = target.getBoundingClientRect();
      if (bounds.width > 0 && bounds.height > 0) {
        setSize(bounds.width, bounds.height, true, bounds.top, bounds.left);
        invalidate();
      }
    };
    syncSize();
    frameId = window.requestAnimationFrame(syncSize);
    return () => {
      if (frameId != null) window.cancelAnimationFrame(frameId);
    };
  }, [invalidate, setSize, targetRef, trigger]);

  return null;
}

// ─── Module body ─────────────────────────────────────────────────────────────

function ModuleUnit({
  prepared,
  position,
  color,
  topOpacity = 1,
}: {
  prepared: PreparedModel;
  position: [number, number, number];
  color: string;
  topOpacity?: number;
}) {
  const clone = useMemo(() => {
    const c = prepared.originalScene.clone(true);
    c.rotation.copy(MODEL_ROTATION);
    return c;
  }, [prepared.originalScene]);

  useEffect(() => {
    applyColor(clone, color, topOpacity);
  }, [clone, color, topOpacity]);

  return (
    <group position={position}>
      <primitive object={clone} scale={prepared.scale} position={prepared.offset} />
    </group>
  );
}

// ─── Wall panel with a face-orientation Y rotation ───────────────────────────

function WallUnit({
  prepared,
  position,
  faceRotationY,
  color,
  opacity = 1,
}: {
  prepared: PreparedModel;
  position: [number, number, number];
  faceRotationY: number;
  color: string;
  opacity?: number;
}) {
  const clone = useMemo(() => {
    const c = prepared.originalScene.clone(true);
    c.rotation.copy(MODEL_ROTATION);
    return c;
  }, [prepared.originalScene]);

  useEffect(() => {
    applyColor(clone, color, 1, opacity);
  }, [clone, color, opacity]);

  return (
    <group position={position} rotation={[0, faceRotationY, 0]}>
      <primitive object={clone} scale={prepared.scale} position={prepared.offset} />
    </group>
  );
}

// ─── Exposed-face detection ───────────────────────────────────────────────────

type WallFace = "north" | "south" | "west" | "east";

function getExposedFaces(
  selectedCells: number[],
  gridColumns: number,
): Array<{ key: string; face: WallFace; col: number; row: number }> {
  const sel = new Set(selectedCells);
  const out: Array<{ key: string; face: WallFace; col: number; row: number }> = [];

  for (const idx of selectedCells) {
    const col = idx % gridColumns;
    const row = Math.floor(idx / gridColumns);

    if (!sel.has((row - 1) * gridColumns + col))
      out.push({ key: `n_${idx}`, face: "north", col, row });
    if (!sel.has((row + 1) * gridColumns + col))
      out.push({ key: `s_${idx}`, face: "south", col, row });
    if (col === 0 || !sel.has(row * gridColumns + (col - 1)))
      out.push({ key: `w_${idx}`, face: "west", col, row });
    if (!sel.has(row * gridColumns + (col + 1)))
      out.push({ key: `e_${idx}`, face: "east", col, row });
  }

  return out;
}

function getDefaultOffsets(
  count: number,
  axisLengthMeters: number,
  minSpacingMeters = PLACEMENT_SPACING_METERS,
) {
  const normalizedCount = Math.max(0, Math.floor(count));

  if (normalizedCount <= 0) return [];
  if (normalizedCount === 1) return [0];

  const usableLength = Math.max(axisLengthMeters * 0.8, 0);
  const minimumSpan = minSpacingMeters * (normalizedCount - 1);
  const step =
    usableLength >= minimumSpan
      ? Math.max(minSpacingMeters, usableLength / (normalizedCount - 1))
      : usableLength / (normalizedCount - 1);
  const totalSpan = step * (normalizedCount - 1);
  const start = -totalSpan / 2;

  return Array.from(
    { length: normalizedCount },
    (_, index) => start + index * step,
  );
}

function getAxisLengthForSide(
  side: PipePlacementSide,
  lengthMeters: number,
  widthMeters: number,
) {
  return side === "east" || side === "west" ? widthMeters : lengthMeters;
}

function approxEqual(
  a: number,
  b: number,
  tolerance = PLACEMENT_SLOT_TOLERANCE_METERS,
) {
  return Math.abs(a - b) <= tolerance;
}

function getSurfaceRowOffset(
  placement: PipePlacement,
  side: PipePlacementSide,
) {
  return side === "top"
    ? (placement.crossOffsetMeters ?? 0)
    : (placement.verticalOffsetMeters ?? 0);
}

function isPlacementSlotOccupied(
  placements: PipePlacement[],
  side: PipePlacementSide,
  offsetMeters: number,
  rowOffsetMeters: number,
) {
  return placements.some(
    (placement) =>
      placement.side === side &&
      approxEqual(placement.offsetMeters ?? 0, offsetMeters) &&
      approxEqual(getSurfaceRowOffset(placement, side), rowOffsetMeters),
  );
}

function getAvailablePlacementSlot(
  side: PipePlacementSide,
  occupiedPlacements: PipePlacement[],
  lengthMeters: number,
  widthMeters: number,
  targetCount: number,
) {
  const axisLength = getAxisLengthForSide(side, lengthMeters, widthMeters);
  const candidates = getDefaultOffsets(targetCount, axisLength);

  for (const offsetMeters of candidates) {
    if (!isPlacementSlotOccupied(occupiedPlacements, side, offsetMeters, 0)) {
      return {
        offsetMeters,
        crossOffsetMeters: 0,
        verticalOffsetMeters: 0,
      };
    }
  }

  return {
    offsetMeters: candidates[candidates.length - 1] ?? 0,
    crossOffsetMeters: 0,
    verticalOffsetMeters: 0,
  };
}

function buildPlacement(
  prefix: "inlet" | "outlet" | "manhole",
  index: number,
  side: PipePlacementSide,
  slot: {
    offsetMeters: number;
    crossOffsetMeters: number;
    verticalOffsetMeters: number;
  },
): PipePlacement {
  return {
    id: `${prefix}-${index + 1}`,
    side,
    offsetMeters: slot.offsetMeters,
    crossOffsetMeters: slot.crossOffsetMeters,
    verticalOffsetMeters: slot.verticalOffsetMeters,
    diameterMm: DEFAULT_PIPE_DIAMETER_MM,
    invert_level: 0,
    shape: "circular",
  };
}

function normalizePlacement(
  placement: PipePlacement,
  index: number,
  prefix: "inlet" | "outlet" | "manhole",
  defaultSide: PipePlacementSide,
): PipePlacement {
  return {
    id: placement.id || `${prefix}-${index + 1}`,
    side: prefix === "manhole" ? "top" : placement.side || defaultSide,
    offsetMeters: placement.offsetMeters ?? 0,
    crossOffsetMeters: placement.crossOffsetMeters ?? 0,
    verticalOffsetMeters: placement.verticalOffsetMeters ?? 0,
    diameterMm: Number.isFinite(Number(placement.diameterMm))
      ? Number(placement.diameterMm)
      : DEFAULT_PIPE_DIAMETER_MM,
    invert_level: Number.isFinite(Number(placement.invert_level))
      ? Number(placement.invert_level)
      : 0,
    shape: placement.shape ?? "circular",
  };
}

function syncPlacements(
  existing: PipePlacement[] | undefined,
  count: number,
  prefix: "inlet" | "outlet" | "manhole",
  defaultSide: PipePlacementSide,
  lengthMeters: number,
  widthMeters: number,
) {
  const normalizedCount = Math.max(0, Math.floor(count));
  const placements = existing ?? [];

  if (normalizedCount === 0) {
    return [];
  }

  if (placements.length === 0) {
    return Array.from({ length: normalizedCount }, (_, index) =>
      buildPlacement(prefix, index, defaultSide, {
        offsetMeters: getDefaultOffsets(
          normalizedCount,
          getAxisLengthForSide(defaultSide, lengthMeters, widthMeters),
        )[index] ?? 0,
        crossOffsetMeters: 0,
        verticalOffsetMeters: 0,
      }),
    );
  }

  const next = placements
    .slice(0, normalizedCount)
    .map((placement, index) =>
      normalizePlacement(placement, index, prefix, defaultSide),
    );

  while (next.length < normalizedCount) {
    const slot = getAvailablePlacementSlot(
      defaultSide,
      next,
      lengthMeters,
      widthMeters,
      normalizedCount,
    );
    next.push(buildPlacement(prefix, next.length, defaultSide, slot));
  }

  return next;
}

function PipeAttachment({
  asset,
  position,
  rotation,
  scale,
  color,
  opacity = 1,
  label,
  labelPosition = [0, 0.72, 0],
  onSelect,
  showLabel = true,
}: {
  asset?: PipeGlbAsset;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
  color: string;
  opacity?: number;
  label?: string;
  labelPosition?: [number, number, number];
  onSelect?: () => void;
  showLabel?: boolean;
}) {
  const glbObject = useMemo(() => asset?.scene.clone(true), [asset]);

  useEffect(() => {
    if (!glbObject) return;
    glbObject.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const base = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        const mat = (base as THREE.Material).clone() as THREE.MeshStandardMaterial;
        mat.color = new THREE.Color(color);
        mat.roughness = 0.55;
        mat.metalness = 0.08;
        mat.transparent = opacity < 1;
        mat.opacity = opacity;
        mesh.material = mat;
      }
    });
  }, [glbObject, color, opacity]);

  return (
    <group
      position={position}
      rotation={rotation}
      scale={scale}
      onClick={(event) => {
        event.stopPropagation();
        onSelect?.();
      }}
      onPointerDown={(event) => event.stopPropagation()}
    >
      {glbObject && asset ? (
        <primitive
          object={glbObject}
          scale={[asset.scale, asset.scale, asset.scale]}
          position={asset.offset}
        />
      ) : (
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.12, 0.12, 1, 20]} />
          <meshStandardMaterial
            color={color}
            roughness={0.55}
            metalness={0.08}
            transparent={opacity < 1}
            opacity={opacity}
          />
        </mesh>
      )}
      {showLabel && label && (
        <Html
          position={labelPosition}
          center
          distanceFactor={14}
          zIndexRange={[100, 0]}
          style={{ pointerEvents: "none" }}
        >
          <div
            style={{
              background: "rgba(255,255,255,0.95)",
              border: "1px solid rgba(11,92,255,0.35)",
              borderRadius: 6,
              color: "#0B5CFF",
              fontSize: 11,
              fontWeight: 700,
              padding: "4px 8px",
              whiteSpace: "nowrap",
              boxShadow: "0 4px 12px rgba(11, 92, 255, 0.12)",
            }}
          >
            {label}
          </div>
        </Html>
      )}
    </group>
  );
}

// ─── Main assembly ────────────────────────────────────────────────────────────

function MegaVaultAssembly({
  selectedCells,
  gridColumns,
  heightM,
  inletCount = 0,
  outletCount = 0,
  manholeCount = 0,
  inletPlacements = [],
  outletPlacements = [],
  manholePlacements = [],
  onPipeSelect,
  onSpacingReady,
  showDimensions,
  showPipeLabels = true,
}: {
  selectedCells: number[];
  gridColumns: number;
  heightM: number;
  inletCount?: number;
  outletCount?: number;
  manholeCount?: number;
  inletPlacements?: PipePlacement[];
  outletPlacements?: PipePlacement[];
  manholePlacements?: PipePlacement[];
  onPipeSelect?: (type: "inlet" | "outlet" | "manhole", id: string) => void;
  onSpacingReady?: (spX: number, spZ: number) => void;
  showDimensions: boolean;
  showPipeLabels?: boolean;
}) {
  const heightMm = nearestHeightMm(heightM);

  const { scene: bllScene } = useGLTF(modelUrl(heightMm, "BLL"));
  const { scene: lwScene } = useGLTF(modelUrl(heightMm, "LW"));
  const { scene: ewScene } = useGLTF(modelUrl(heightMm, "EW"));
  const { scene: inletScene } = useGLTF(INLET_MODEL_PATH);
  const { scene: manholeScene } = useGLTF(MANHOLE_RECTANGULAR_MODEL_PATH);

  const preparedBLL = usePrepareScene(bllScene, heightMm);
  const preparedLW = usePrepareScene(lwScene, heightMm);
  const preparedEW = usePrepareScene(ewScene, heightMm);
  const preparedInlet = usePrepareGlb(inletScene, PIPE_TARGET_SIZE, INLET_PREP_ROTATION);
  const preparedManhole = usePrepareGlb(manholeScene, PIPE_TARGET_SIZE * 0.65, MANHOLE_PREP_ROTATION);

  const spX = preparedBLL.footprintX > 0.1 ? preparedBLL.footprintX : MODULE_LEN_M;
  const spZ = preparedBLL.footprintZ > 0.1 ? preparedBLL.footprintZ : MODULE_WID_M;

  useEffect(() => {
    onSpacingReady?.(spX, spZ);
  }, [spX, spZ, onSpacingReady]);

  const { modulePositions, wallItems, cx, cz, dimInfo, boundsInfo } = useMemo(() => {
    if (!selectedCells.length) {
      return {
        modulePositions: [],
        wallItems: [],
        cx: 0,
        cz: 0,
        dimInfo: null,
        boundsInfo: null,
      };
    }

    const cols = selectedCells.map((i) => i % gridColumns);
    const rows = selectedCells.map((i) => Math.floor(i / gridColumns));
    const minCol = Math.min(...cols);
    const maxCol = Math.max(...cols);
    const minRow = Math.min(...rows);
    const maxRow = Math.max(...rows);
    const cx = ((minCol + maxCol) / 2 + 0.5) * spX;
    const cz = ((minRow + maxRow) / 2 + 0.5) * spZ;
    const spanCols = maxCol - minCol + 1;
    const spanRows = maxRow - minRow + 1;

    const modulePositions = selectedCells.map((idx) => ({
      key: idx,
      position: [
        (idx % gridColumns) * spX,
        0,
        Math.floor(idx / gridColumns) * spZ,
      ] as [number, number, number],
    }));

    const wallItems = getExposedFaces(selectedCells, gridColumns).map(
      ({ key, face, col, row }) => {
        const mx = col * spX;
        const mz = row * spZ;

        switch (face) {
          case "north":
            return {
              key, type: "LW" as const, face,
              position: [mx, 0, mz - spZ / 2] as [number, number, number],
              rotY: 0,
            };
          case "south":
            return {
              key, type: "LW" as const, face,
              position: [mx, 0, mz + spZ / 2] as [number, number, number],
              rotY: Math.PI,
            };
          case "west":
            return {
              key, type: "EW" as const, face,
              position: [mx - spX / 2, 0, mz] as [number, number, number],
              rotY: Math.PI / 2,
            };
          case "east":
            return {
              key, type: "EW" as const, face,
              position: [mx + spX / 2, 0, mz] as [number, number, number],
              rotY: -Math.PI / 2,
            };
        }
      },
    );

    return {
      modulePositions,
      wallItems,
      cx,
      cz,
      dimInfo: { minCol, maxCol, minRow, maxRow, cx, cz, spanCols, spanRows },
      boundsInfo: {
        minCol,
        maxCol,
        minRow,
        maxRow,
        spanCols,
        spanRows,
      },
    };
  }, [selectedCells, gridColumns, spX, spZ]);

  const pipePlacements = useMemo(() => {
    if (!boundsInfo) {
      return {
        inlets: [] as PipePlacement[],
        outlets: [] as PipePlacement[],
        manholes: [] as PipePlacement[],
      };
    }

    const lengthMeters = Math.max(boundsInfo.spanCols * spX, spX);
    const widthMeters = Math.max(boundsInfo.spanRows * spZ, spZ);

    return {
      inlets: syncPlacements(
        inletPlacements,
        inletCount,
        "inlet",
        "west",
        lengthMeters,
        widthMeters,
      ),
      outlets: syncPlacements(
        outletPlacements,
        outletCount,
        "outlet",
        "south",
        lengthMeters,
        widthMeters,
      ),
      manholes: syncPlacements(
        manholePlacements,
        manholeCount,
        "manhole",
        "top",
        lengthMeters,
        widthMeters,
      ),
    };
  }, [
    boundsInfo,
    inletCount,
    inletPlacements,
    manholeCount,
    manholePlacements,
    outletCount,
    outletPlacements,
    spX,
    spZ,
  ]);

  const maxPipeVerticalOffset = Math.max(heightM, 0.25);

  const isPipeInvalid = (placement: PipePlacement): boolean => {
    if (placement.side === "top") return false;
    const diamMm = Number.isFinite(Number(placement.diameterMm))
      ? Number(placement.diameterMm)
      : DEFAULT_PIPE_DIAMETER_MM;
    const pipeH = Math.max(0.22, heightM * 0.58);
    const vOffset = clamp(
      placement.verticalOffsetMeters ?? 0,
      -maxPipeVerticalOffset,
      maxPipeVerticalOffset,
    );
    const pipeY = pipeH + vOffset;
    const pipeRadius = diamMm / 2000;
    const minY = pipeRadius;
    const maxY = heightM - pipeRadius;
    return pipeY < minY - 0.001 || pipeY > maxY + 0.001;
  };

  const getPipeTransform = (
    placement: PipePlacement,
    pipeType: "inlet" | "outlet" | "manhole" = "inlet",
  ): {
    position: [number, number, number];
    rotation: [number, number, number];
    scale: [number, number, number];
    diameterScale: number;
  } => {
    if (!boundsInfo) {
      return {
        position: [0, 0, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        diameterScale: 1,
      };
    }

    const offsetMeters = placement.offsetMeters ?? 0;
    const crossOffsetMeters = placement.crossOffsetMeters ?? 0;
    const verticalOffsetMeters = placement.verticalOffsetMeters ?? 0;
    const diameterMm = Number.isFinite(Number(placement.diameterMm))
      ? Number(placement.diameterMm)
      : DEFAULT_PIPE_DIAMETER_MM;
    // Scale so the visual pipe diameter equals diameterMm in metres (1 unit = 1 m).
    // preparedInlet.height / depth are the diameter dimensions of the normalised model.
    const diameterM = diameterMm / 1000;
    const modelDiamDim =
      Math.min(preparedInlet.height, preparedInlet.depth) ||
      DEFAULT_PIPE_DIAMETER_MM / 1000;
    const diameterScale = diameterM / modelDiamDim;
    const pipeLengthScale = 1.0;
    // Outlets are fixed at floor level (invert = 0); only inlets can move vertically.
    const pipeHeight =
      pipeType === "outlet" ? diameterM / 2 : Math.max(0.22, heightM * 0.58);
    const topY = heightM;
    const safeVerticalOffset =
      pipeType === "outlet"
        ? 0
        : clamp(verticalOffsetMeters, -maxPipeVerticalOffset, maxPipeVerticalOffset);
    // Snap to module grid centers using spX/spZ as the source of truth
    let snappedOffsetX = snapToColumnCenter(offsetMeters, spX);
    let snappedOffsetZ = snapToRowCenter(crossOffsetMeters, spZ);

    // Validate and correct to the nearest selected module
    const targetCol = Math.round(snappedOffsetX / spX);
    const targetRow = Math.round(snappedOffsetZ / spZ);

    if (placement.side === "north" || placement.side === "south") {
      snappedOffsetX = nearestValidColumn(targetCol, selectedCells, gridColumns) * spX;
    } else if (placement.side === "east" || placement.side === "west") {
      snappedOffsetZ = nearestValidRow(targetRow, selectedCells, gridColumns) * spZ;
    } else {
      const valid = nearestValidCell(targetCol, targetRow, selectedCells, gridColumns);
      snappedOffsetX = valid.col * spX;
      snappedOffsetZ = valid.row * spZ;
    }

    const pipeScale: [number, number, number] = [pipeLengthScale, diameterScale, diameterScale];

    switch (placement.side) {
      case "north":
        return {
          position: [
            snappedOffsetX,
            pipeHeight + safeVerticalOffset,
            boundsInfo.minRow * spZ - spZ / 2,
          ] as [number, number, number],
          rotation: [0, Math.PI / 2, 0] as [number, number, number],
          scale: pipeScale,
          diameterScale,
        };
      case "south":
        return {
          position: [
            snappedOffsetX,
            pipeHeight + safeVerticalOffset,
            boundsInfo.maxRow * spZ + spZ / 2,
          ] as [number, number, number],
          rotation: [0, -Math.PI / 2, 0] as [number, number, number],
          scale: pipeScale,
          diameterScale,
        };
      case "east":
        return {
          position: [
            boundsInfo.maxCol * spX + spX / 2,
            pipeHeight + safeVerticalOffset,
            snappedOffsetZ,
          ] as [number, number, number],
          rotation: [0, Math.PI, 0] as [number, number, number],
          scale: pipeScale,
          diameterScale,
        };
      case "top":
        return {
          position: [
            snappedOffsetX,
            topY + safeVerticalOffset,
            snappedOffsetZ,
          ] as [number, number, number],
          rotation: [0, 0, 0] as [number, number, number],
          scale: [1, 1, 1] as [number, number, number],
          diameterScale: 1,
        };
      case "west":
      default:
        return {
          position: [
            boundsInfo.minCol * spX - spX / 2,
            pipeHeight + safeVerticalOffset,
            snappedOffsetZ,
          ] as [number, number, number],
          rotation: [0, 0, 0] as [number, number, number],
          scale: pipeScale,
          diameterScale,
        };
    }
  };

  return (
    <group position={[-cx, 0, -cz]}>
      {modulePositions.map(({ key, position }) => (
        <ModuleUnit
          key={key}
          prepared={preparedBLL}
          position={position}
          color="#7B8FA8"
          topOpacity={0.25}
        />
      ))}

      {wallItems.map(({ key, type, face, position, rotY }) => (
        <WallUnit
          key={key}
          prepared={type === "LW" ? preparedLW : preparedEW}
          position={position}
          faceRotationY={rotY}
          color="#8A9EBC"
          opacity={face === "west" ? 0.25 : 1}
        />
      ))}

      {pipePlacements.inlets.map((pipe) => {
        const transform = getPipeTransform(pipe, "inlet");
        const invalid = isPipeInvalid(pipe);
        const pipeH = Math.max(0.22, heightM * 0.58);
        const pipeY = pipeH + clamp(pipe.verticalOffsetMeters ?? 0, -maxPipeVerticalOffset, maxPipeVerticalOffset);
        const labelLocalY = 0.5 / transform.diameterScale;
        return (
          <PipeAttachment
            key={pipe.id}
            asset={preparedInlet}
            position={transform.position}
            rotation={transform.rotation}
            scale={transform.scale}
            color={invalid ? "#EF4444" : "#6F7F95"}
            opacity={invalid ? 0.45 : 1}
            labelPosition={[0, labelLocalY, 0]}
            label={`Inlet ${pipe.id.split("-").pop()} h:${pipeY.toFixed(2)}m${invalid ? " ⚠ INVALID" : ""}`}
            showLabel={showPipeLabels}
            onSelect={() => onPipeSelect?.("inlet", pipe.id)}
          />
        );
      })}

      {pipePlacements.outlets.map((pipe) => {
        const transform = getPipeTransform(pipe, "outlet");
        const diameterM = (Number.isFinite(Number(pipe.diameterMm)) ? Number(pipe.diameterMm) : DEFAULT_PIPE_DIAMETER_MM) / 1000;
        const pipeY = diameterM / 2;
        const labelLocalY = 0.5 / transform.diameterScale;
        return (
          <PipeAttachment
            key={pipe.id}
            asset={preparedInlet}
            position={transform.position}
            rotation={transform.rotation}
            scale={transform.scale}
            color="#3F9D7A"
            labelPosition={[0, labelLocalY, 0]}
            label={`Outlet ${pipe.id.split("-").pop()} h:${pipeY.toFixed(2)}m`}
            showLabel={showPipeLabels}
            onSelect={() => onPipeSelect?.("outlet", pipe.id)}
          />
        );
      })}

      {pipePlacements.manholes.map((pipe) => {
        const transform = getPipeTransform(pipe);
        return (
          <PipeAttachment
            key={pipe.id}
            asset={preparedManhole}
            position={transform.position}
            rotation={transform.rotation}
            scale={transform.scale}
            color="#8B95A1"
            labelPosition={[0, preparedManhole.height + 0.4, 0]}
            label={`Manhole ${pipe.id.split("-").pop()}`}
            showLabel={showPipeLabels}
            onSelect={() => onPipeSelect?.("manhole", pipe.id)}
          />
        );
      })}

      {showDimensions && dimInfo && (
        <>
          {/* Length — south face */}
          <DimensionCallout
            from={[dimInfo.cx, -0.1, dimInfo.maxRow * spZ + spZ / 2]}
            to={[dimInfo.cx, -0.45, dimInfo.maxRow * spZ + spZ / 2 + 1.1]}
            label={`L: ${(dimInfo.spanCols * spX).toFixed(3)} m`}
          />
          {/* Width — east face */}
          <DimensionCallout
            from={[dimInfo.maxCol * spX + spX / 2, -0.1, dimInfo.cz]}
            to={[dimInfo.maxCol * spX + spX / 2 + 1.0, -0.45, dimInfo.cz]}
            label={`W: ${(dimInfo.spanRows * spZ).toFixed(3)} m`}
          />
          {/* Height — north-west corner */}
          <DimensionCallout
            from={[dimInfo.minCol * spX - spX / 2, heightM / 2, dimInfo.minRow * spZ - spZ / 2]}
            to={[dimInfo.minCol * spX - spX / 2 - 1.1, heightM / 2, dimInfo.minRow * spZ - spZ / 2 - 0.8]}
            label={`H: ${heightM.toFixed(3)} m`}
          />
        </>
      )}
    </group>
  );
}

// ─── Canvas loading fallback ──────────────────────────────────────────────────

function LoadingOverlay() {
  return (
    <Html center>
      <div
        style={{
          background: "rgba(255,255,255,0.96)",
          borderRadius: 12,
          color: "#0B5CFF",
          fontSize: 14,
          fontWeight: 700,
          padding: "12px 18px",
          boxShadow: "0 10px 30px rgba(0,0,0,0.08)",
          whiteSpace: "nowrap",
        }}
      >
        Loading 3D modules…
      </div>
    </Html>
  );
}

// ─── Public component ─────────────────────────────────────────────────────────

export interface MegaVaultTank3DProps {
  selectedCells: number[];
  gridRows: number;
  gridColumns: number;
  heightM: number;
  inletCount?: number;
  outletCount?: number;
  manholeCount?: number;
  inletPlacements?: PipePlacement[];
  outletPlacements?: PipePlacement[];
  manholePlacements?: PipePlacement[];
  onPipeOffsetChange?: (
    type: "inlet" | "outlet" | "manhole",
    id: string,
    offsetMeters: number,
  ) => void;
  onPipeVerticalOffsetChange?: (
    type: "inlet" | "outlet" | "manhole",
    id: string,
    verticalOffsetMeters: number,
  ) => void;
  onPipeCrossOffsetChange?: (
    type: "inlet" | "outlet" | "manhole",
    id: string,
    crossOffsetMeters: number,
  ) => void;
}

export function MegaVaultTank3D({
  selectedCells,
  gridRows,
  gridColumns,
  heightM,
  inletCount = 0,
  outletCount = 0,
  manholeCount = 0,
  inletPlacements = [],
  outletPlacements = [],
  manholePlacements = [],
  onPipeOffsetChange,
  onPipeVerticalOffsetChange,
  onPipeCrossOffsetChange,
}: MegaVaultTank3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const screenshotRef = useRef<ScreenshotCaptureRef>(null);
  const [selectedPipe, setSelectedPipe] = useState<{
    type: "inlet" | "outlet" | "manhole";
    id: string;
  } | null>(null);
  const [isPipeConfigExpanded, setIsPipeConfigExpanded] = useState(false);
  const [activeVerticalOffsetRaw, setActiveVerticalOffsetRaw] = useState<Record<string, string>>({});

  const [materialsOpen, setMaterialsOpen] = useState(false);
  const [showDimensions, setShowDimensions] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [spX, setSpX] = useState(MODULE_LEN_M);
  const [spZ, setSpZ] = useState(MODULE_WID_M);
  const handleSpacingReady = useCallback((x: number, z: number) => {
    setSpX(x);
    setSpZ(z);
  }, []);

  const count = selectedCells.length;

  const extentX = Math.min(gridColumns, 30) * spX;
  const extentZ = Math.min(gridRows, 30) * spZ;
  const diagonal = Math.sqrt(extentX ** 2 + extentZ ** 2) || 10;
  const camDist = Math.max(20, diagonal * 1.1 + heightM * 2);
  const gridSize = Math.max(extentX, extentZ, 20) + 20;

  const materials = useMemo(() => {
    const faces = getExposedFaces(selectedCells, gridColumns);
    const lwCount = faces.filter((f) => f.face === "north" || f.face === "south").length;
    const ewCount = faces.filter((f) => f.face === "west" || f.face === "east").length;
    return {
      modules: count,
      longWalls: lwCount,
      endWalls: ewCount,
      totalWalls: lwCount + ewCount,
    };
  }, [selectedCells, gridColumns, count]);

  const selectedPlacement =
    selectedPipe?.type === "inlet"
      ? inletPlacements.find((item) => item.id === selectedPipe.id) ?? null
      : selectedPipe?.type === "outlet"
        ? outletPlacements.find((item) => item.id === selectedPipe.id) ?? null
        : selectedPipe?.type === "manhole"
          ? manholePlacements.find((item) => item.id === selectedPipe.id) ?? null
          : null;

  const selectedBounds = useMemo(() => {
    if (!selectedCells.length) {
      return null;
    }

    const cols = selectedCells.map((i) => i % gridColumns);
    const rows = selectedCells.map((i) => Math.floor(i / gridColumns));

    return {
      minCol: Math.min(...cols),
      maxCol: Math.max(...cols),
      minRow: Math.min(...rows),
      maxRow: Math.max(...rows),
      spanCols: Math.max(1, Math.max(...cols) - Math.min(...cols) + 1),
      spanRows: Math.max(1, Math.max(...rows) - Math.min(...rows) + 1),
    };
  }, [gridColumns, selectedCells]);

  const selectedManholeCol = selectedPlacement && selectedBounds
    ? Math.min(
        selectedBounds.spanCols,
        Math.max(
          1,
          Math.round(
            (selectedPlacement.offsetMeters ?? 0) / spX -
              selectedBounds.minCol,
          ) + 1,
        ),
      )
    : 1;
  const selectedManholeRow = selectedPlacement && selectedBounds
    ? Math.min(
        selectedBounds.spanRows,
        Math.max(
          1,
          Math.round(
            (selectedPlacement.crossOffsetMeters ?? 0) / spZ -
              selectedBounds.minRow,
          ) + 1,
        ),
      )
    : 1;

  const maxPipeVerticalOffset = Math.max(heightM, 0.25);

  const isNSPipe = selectedPlacement?.side === "north" || selectedPlacement?.side === "south";
  const isEWPipe = selectedPlacement?.side === "east" || selectedPlacement?.side === "west";

  // column displayed for the selected non-manhole pipe (1-indexed)
  const selectedPipeCol = selectedPlacement && selectedBounds && isNSPipe
    ? Math.min(
        selectedBounds.spanCols,
        Math.max(1, Math.round((selectedPlacement.offsetMeters ?? 0) / spX - selectedBounds.minCol) + 1),
      )
    : 1;
  // row displayed for the selected non-manhole pipe (1-indexed)
  const selectedPipeRow = selectedPlacement && selectedBounds && isEWPipe
    ? Math.min(
        selectedBounds.spanRows,
        Math.max(1, Math.round((selectedPlacement.crossOffsetMeters ?? 0) / spZ - selectedBounds.minRow) + 1),
      )
    : 1;

  const selectedPipeIsInvalid = useMemo(() => {
    if (!selectedPlacement || selectedPlacement.side === "top") return false;
    const diamMm = Number.isFinite(Number(selectedPlacement.diameterMm))
      ? Number(selectedPlacement.diameterMm)
      : DEFAULT_PIPE_DIAMETER_MM;
    const pipeH = Math.max(0.22, heightM * 0.58);
    const vOffset = Math.min(maxPipeVerticalOffset, Math.max(-maxPipeVerticalOffset, selectedPlacement.verticalOffsetMeters ?? 0));
    const pipeY = pipeH + vOffset;
    const pipeRadius = diamMm / 2000;
    const minY = pipeRadius;
    const maxY = heightM - pipeRadius;
    return pipeY < minY - 0.001 || pipeY > maxY + 0.001;
  }, [selectedPlacement, heightM, maxPipeVerticalOffset]);

  useEffect(() => {
    if (!selectedPipe) setIsPipeConfigExpanded(false);
  }, [selectedPipe]);

  // ESC exits fullscreen
  useEffect(() => {
    if (!isFullscreen) return undefined;
    const handler = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      flushSync(() => setIsFullscreen(false));
      syncPageLayoutAfterFullscreenToggle();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isFullscreen]);

  // Lock page scroll while fullscreen
  useLayoutEffect(() => {
    const root = document.documentElement;
    const { overflowX: rx, overflowY: ry } = root.style;
    const { overflowX: bx, overflowY: by } = document.body.style;
    root.style.overflowX = "hidden";
    document.body.style.overflowX = "hidden";
    if (isFullscreen) {
      root.style.overflowY = "hidden";
      document.body.style.overflowY = "hidden";
    }
    return () => {
      root.style.overflowX = rx;
      root.style.overflowY = ry;
      document.body.style.overflowX = bx;
      document.body.style.overflowY = by;
    };
  }, [isFullscreen]);

  const handleFullscreenToggle = () => {
    flushSync(() => setIsFullscreen((prev) => !prev));
    syncPageLayoutAfterFullscreenToggle();
  };

  const handleExport = () => {
    const dataURL = screenshotRef.current?.capture();
    if (!dataURL) return;
    const link = document.createElement("a");
    link.href = dataURL;
    link.download = "megavault-3d.png";
    link.click();
  };

  const btnBase: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    gap: 7,
    padding: "7px 12px",
    borderRadius: 8,
    border: "none",
    fontSize: 13,
    fontWeight: 600,
    cursor: "pointer",
    fontFamily: "Inter, Roboto, sans-serif",
    transition: "background 0.15s",
  };

  return (
    <div
      ref={containerRef}
      style={{
        position: isFullscreen ? "fixed" : "relative",
        inset: isFullscreen ? 0 : undefined,
        zIndex: isFullscreen ? 1250 : undefined,
        width: "100%",
        height: isFullscreen ? "100dvh" : "100%",
        overflow: "hidden",
        background: "#EFF3F8",
        borderRadius: isFullscreen ? 0 : undefined,
      }}
    >
      <Canvas
        gl={{ preserveDrawingBuffer: true, antialias: true }}
        resize={{ debounce: { scroll: 0, resize: 0 }, offsetSize: true }}
        style={{ width: "100%", height: "100%" }}
      >
        <ImmediateCanvasResize targetRef={containerRef} trigger={isFullscreen} />
        <ScreenshotCapture captureRef={screenshotRef} />

        <PerspectiveCamera
          makeDefault
          position={[camDist * 0.65, camDist * 0.55, camDist]}
          fov={42}
        />
        <OrbitControls
          enablePan
          enableZoom
          enableRotate
          target={[0, heightM * 0.4, 0]}
          maxPolarAngle={Math.PI / 2.05}
          minDistance={5}
          maxDistance={camDist * 4}
        />

        <ambientLight intensity={1.1} />
        <directionalLight
          position={[camDist * 0.6, camDist * 0.8, camDist * 0.4]}
          intensity={1.1}
        />
        <directionalLight
          position={[-camDist * 0.4, camDist * 0.3, -camDist * 0.3]}
          intensity={0.35}
        />

        {count === 0 ? (
          <Html center>
            <div
              style={{
                background: "rgba(255,255,255,0.92)",
                borderRadius: 10,
                color: "#374151",
                fontSize: 13,
                fontWeight: 600,
                padding: "12px 16px",
                boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
                textAlign: "center",
              }}
            >
              Select modules in the grid to see the 3D view
            </div>
          </Html>
        ) : (
          <Suspense fallback={<LoadingOverlay />}>
            <MegaVaultAssembly
              selectedCells={selectedCells}
              gridColumns={gridColumns}
              heightM={heightM}
              inletCount={inletCount}
              outletCount={outletCount}
              manholeCount={manholeCount}
              inletPlacements={inletPlacements}
              outletPlacements={outletPlacements}
              manholePlacements={manholePlacements}
              onPipeSelect={(type, id) => setSelectedPipe({ type, id })}
              onSpacingReady={handleSpacingReady}
              showDimensions={showDimensions && !selectedPipe && !materialsOpen}
              showPipeLabels={!selectedPipe}
            />
          </Suspense>
        )}

        <Grid
          args={[gridSize, gridSize]}
          cellSize={spX}
          cellThickness={0.5}
          cellColor="#C8D6E5"
          sectionSize={spX * 5}
          sectionThickness={1}
          sectionColor="#0B5CFF"
          fadeDistance={gridSize * 1.5}
          fadeStrength={1}
          position={[0, -0.02, 0]}
        />
      </Canvas>

      {/* ── Top-left legend ────────────────────────────────────────────── */}
      <div
        style={{
          position: "absolute",
          top: 12,
          left: 12,
          borderRadius: 10,
          border: "1px solid rgba(255,255,255,0.6)",
          background: "rgba(255,255,255,0.92)",
          padding: "10px 14px",
          fontSize: 12,
          boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
          backdropFilter: "blur(8px)",
          fontFamily: "Inter, Roboto, sans-serif",
          pointerEvents: "none",
        }}
      >
        <div style={{ fontSize: 13, fontWeight: 600, color: "#14479E", marginBottom: 6 }}>
          3D Legend
        </div>
        {[
          { color: "#7B8FA8", label: "BLL Module" },
          { color: "#8A9EBC", label: "LW Long Wall" },
          { color: "#8A9EBC", label: "EW End Wall" },
        ].map(({ color, label }) => (
          <div
            key={label}
            style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4, color: "#4B5563" }}
          >
            <span
              style={{ width: 12, height: 12, borderRadius: 2, background: color, display: "inline-block", flexShrink: 0 }}
            />
            {label}
          </div>
        ))}
      </div>

      {selectedPipe && selectedPlacement && (
        <div
          style={
            isPipeConfigExpanded
              ? { position: "fixed", inset: 0, zIndex: 1600, display: "flex", alignItems: "flex-start", justifyContent: "center", background: "rgba(0,0,0,0.4)", padding: "40px 16px 16px" }
              : { position: "absolute", right: 12, top: 12, zIndex: 30 }
          }
          onClick={(e) => { if (isPipeConfigExpanded && e.target === e.currentTarget) setIsPipeConfigExpanded(false); }}
        >
          <div
            style={
              isPipeConfigExpanded
                ? { width: "100%", maxWidth: 520, borderRadius: 16, border: "1px solid rgba(255,255,255,0.7)", background: "rgba(255,255,255,0.98)", padding: 20, boxShadow: "0 20px 60px rgba(0,0,0,0.18)", overflowY: "auto", maxHeight: "85vh" }
                : { width: 320, maxWidth: "calc(100% - 24px)", borderRadius: 12, border: "1px solid rgba(255,255,255,0.65)", background: "rgba(255,255,255,0.96)", padding: 14, boxShadow: "0 10px 30px rgba(0,0,0,0.14)", backdropFilter: "blur(8px)", overflowY: "auto", maxHeight: "90vh" }
            }
          >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 10,
              gap: 8,
            }}
          >
            <div style={{ fontSize: 14, fontWeight: 700, color: "#14479E" }}>
              {selectedPipe.type === "inlet"
                ? "Inlet"
                : selectedPipe.type === "outlet"
                  ? "Outlet"
                  : "Manhole"}{" "}
              Configuration
            </div>
            <button
              type="button"
              onClick={() => setSelectedPipe(null)}
              style={{
                border: "none",
                background: "transparent",
                color: "#6B7280",
                cursor: "pointer",
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              Close
            </button>
          </div>

          <div style={{ display: "grid", gap: 10 }}>
            {selectedPipe.type !== "manhole" ? (
              <>
                {/* Column selector for north/south pipes */}
                {isNSPipe && (
                  <label style={{ display: "grid", gap: 4 }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: "#4B5563" }}>
                      Column (Left to Right)
                    </span>
                    <select
                      value={selectedPipeCol}
                      onChange={(event) => {
                        const col = Number(event.target.value) - 1;
                        const offsetMeters = ((selectedBounds?.minCol ?? 0) + col) * spX;
                        onPipeOffsetChange?.(selectedPipe.type, selectedPlacement.id, offsetMeters);
                      }}
                      style={{
                        width: "100%",
                        borderRadius: 8,
                        border: "1px solid #D1D5DB",
                        padding: "8px 10px",
                        background: "#fff",
                      }}
                    >
                      {Array.from({ length: selectedBounds?.spanCols ?? 1 }).map((_, i) => (
                        <option key={i} value={i + 1}>{i + 1}</option>
                      ))}
                    </select>
                  </label>
                )}

                {/* Row selector for east/west pipes */}
                {isEWPipe && (
                  <label style={{ display: "grid", gap: 4 }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: "#4B5563" }}>
                      Row (Back to Front)
                    </span>
                    <select
                      value={selectedPipeRow}
                      onChange={(event) => {
                        const row = Number(event.target.value) - 1;
                        const crossOffsetMeters = ((selectedBounds?.minRow ?? 0) + row) * spZ;
                        onPipeCrossOffsetChange?.(selectedPipe.type, selectedPlacement.id, crossOffsetMeters);
                      }}
                      style={{
                        width: "100%",
                        borderRadius: 8,
                        border: "1px solid #D1D5DB",
                        padding: "8px 10px",
                        background: "#fff",
                      }}
                    >
                      {Array.from({ length: selectedBounds?.spanRows ?? 1 }).map((_, i) => (
                        <option key={i} value={i + 1}>{i + 1}</option>
                      ))}
                    </select>
                  </label>
                )}

                {selectedPipe.type === "inlet" && (
                <label style={{ display: "grid", gap: 4 }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: "#4B5563" }}>
                    Invert Level (m)
                  </span>
                  <input
                    type="number"
                    min={-maxPipeVerticalOffset}
                    max={maxPipeVerticalOffset}
                    value={
                      activeVerticalOffsetRaw[selectedPlacement.id] !== undefined
                        ? activeVerticalOffsetRaw[selectedPlacement.id]
                        : (selectedPlacement.verticalOffsetMeters ?? 0).toFixed(3)
                    }
                    onChange={(event) => {
                      setActiveVerticalOffsetRaw((prev) => ({
                        ...prev,
                        [selectedPlacement.id]: event.target.value,
                      }));
                      const value = Number(event.target.value);
                      if (!Number.isNaN(value) && event.target.value.trim() !== "") {
                        onPipeVerticalOffsetChange?.(
                          selectedPipe.type,
                          selectedPlacement.id,
                          clamp(value, -maxPipeVerticalOffset, maxPipeVerticalOffset),
                        );
                      }
                    }}
                    onBlur={() =>
                      setActiveVerticalOffsetRaw((prev) => {
                        const next = { ...prev };
                        delete next[selectedPlacement.id];
                        return next;
                      })
                    }
                    step="0.01"
                    style={{
                      width: "100%",
                      borderRadius: 8,
                      border: "1px solid #D1D5DB",
                      padding: "8px 10px",
                    }}
                  />
                </label>
                )}

                {/* For top-side non-manhole pipes: X and Z dropdowns */}
                {selectedPlacement.side === "top" && (
                  <>
                    <label style={{ display: "grid", gap: 4 }}>
                      <span style={{ fontSize: 12, fontWeight: 600, color: "#4B5563" }}>
                        Column (Left to Right)
                      </span>
                      <select
                        value={Math.min(selectedBounds?.spanCols ?? 1, Math.max(1, Math.round((selectedPlacement.offsetMeters ?? 0) / spX - (selectedBounds?.minCol ?? 0)) + 1))}
                        onChange={(event) => {
                          const col = Number(event.target.value) - 1;
                          onPipeOffsetChange?.(selectedPipe.type, selectedPlacement.id, ((selectedBounds?.minCol ?? 0) + col) * spX);
                        }}
                        style={{ width: "100%", borderRadius: 8, border: "1px solid #D1D5DB", padding: "8px 10px", background: "#fff" }}
                      >
                        {Array.from({ length: selectedBounds?.spanCols ?? 1 }).map((_, i) => (
                          <option key={i} value={i + 1}>{i + 1}</option>
                        ))}
                      </select>
                    </label>
                    <label style={{ display: "grid", gap: 4 }}>
                      <span style={{ fontSize: 12, fontWeight: 600, color: "#4B5563" }}>
                        Row (Back to Front)
                      </span>
                      <select
                        value={Math.min(selectedBounds?.spanRows ?? 1, Math.max(1, Math.round((selectedPlacement.crossOffsetMeters ?? 0) / spZ - (selectedBounds?.minRow ?? 0)) + 1))}
                        onChange={(event) => {
                          const row = Number(event.target.value) - 1;
                          onPipeCrossOffsetChange?.(selectedPipe.type, selectedPlacement.id, ((selectedBounds?.minRow ?? 0) + row) * spZ);
                        }}
                        style={{ width: "100%", borderRadius: 8, border: "1px solid #D1D5DB", padding: "8px 10px", background: "#fff" }}
                      >
                        {Array.from({ length: selectedBounds?.spanRows ?? 1 }).map((_, i) => (
                          <option key={i} value={i + 1}>{i + 1}</option>
                        ))}
                      </select>
                    </label>
                  </>
                )}
              </>
            ) : (
              <>
                <label style={{ display: "grid", gap: 4 }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: "#4B5563" }}>
                    Selected Column (Left to Right)
                  </span>
                  <select
                    value={selectedManholeCol}
                    onChange={(event) => {
                      const col = Number(event.target.value) - 1;
                      const offsetMeters =
                        ((selectedBounds?.minCol ?? 0) + col) * spX;
                      onPipeOffsetChange?.(
                        selectedPipe.type,
                        selectedPipe.id,
                        offsetMeters,
                      );
                    }}
                    style={{
                      width: "100%",
                      borderRadius: 8,
                      border: "1px solid #D1D5DB",
                      padding: "8px 10px",
                      background: "#fff",
                    }}
                  >
                    {Array.from({
                      length: selectedBounds?.spanCols ?? 1,
                    }).map((_, i) => (
                      <option key={i} value={i + 1}>
                        {i + 1}
                      </option>
                    ))}
                  </select>
                </label>

                <label style={{ display: "grid", gap: 4 }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: "#4B5563" }}>
                    Selected Row (Back to Front)
                  </span>
                  <select
                    value={selectedManholeRow}
                    onChange={(event) => {
                      const row = Number(event.target.value) - 1;
                      const crossOffsetMeters =
                        ((selectedBounds?.minRow ?? 0) + row) * spZ;
                      onPipeCrossOffsetChange?.(
                        selectedPipe.type,
                        selectedPipe.id,
                        crossOffsetMeters,
                      );
                    }}
                    style={{
                      width: "100%",
                      borderRadius: 8,
                      border: "1px solid #D1D5DB",
                      padding: "8px 10px",
                      background: "#fff",
                    }}
                  >
                    {Array.from({
                      length: selectedBounds?.spanRows ?? 1,
                    }).map((_, i) => (
                      <option key={i} value={i + 1}>
                        {i + 1}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}
          </div>

          {/* Engineering Summary — temporarily hidden
          <div
            style={{
              marginTop: 14,
              borderRadius: 8,
              border: "1px solid #E2E8F0",
              background: "#F8FAFF",
              padding: 12,
            }}
          >
            <div
              style={{
                marginBottom: 8,
                fontSize: 10,
                fontWeight: 700,
                color: "#94A3B8",
                textTransform: "uppercase",
                letterSpacing: "0.06em",
              }}
            >
              Engineering Summary
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              {(
                [
                  { label: "Tank Height", value: `${heightM.toFixed(3)} m`, accent: "#1E293B" },
                  { label: "Min Pipe Height", value: "0.000 m", accent: "#10B981" },
                  { label: "Max Pipe Height", value: `${heightM.toFixed(3)} m`, accent: "#F59E0B" },
                ] as Array<{ label: string; value: string; accent: string }>
              ).map(({ label, value, accent }) => (
                <div key={label} style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                  <span style={{ color: "#64748B" }}>{label}</span>
                  <span style={{ fontFamily: "monospace", fontWeight: 600, color: accent }}>{value}</span>
                </div>
              ))}
            </div>
          </div>
          */}
        </div>
      </div>
      )}

      {/* ── Bottom-right control panel ─────────────────────────────────── */}
      <div
        style={{
          position: "absolute",
          bottom: 12,
          right: 12,
          display: "flex",
          flexDirection: "column",
          gap: 6,
          borderRadius: 12,
          border: "1px solid rgba(255,255,255,0.6)",
          background: "rgba(255,255,255,0.92)",
          padding: 10,
          boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
          backdropFilter: "blur(8px)",
          zIndex: 10,
        }}
      >
        <button
          type="button"
          onClick={() => setMaterialsOpen(true)}
          style={{ ...btnBase, background: "#F3F6FB", color: "#14479E" }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 20h20M6 20V10M10 20V4M14 20V10M18 20V4" />
          </svg>
          Materials
        </button>

        <button
          type="button"
          onClick={() => setShowDimensions((prev) => !prev)}
          style={{
            ...btnBase,
            background: showDimensions ? "#0B5CFF" : "#F3F6FB",
            color: showDimensions ? "#fff" : "#14479E",
          }}
        >
          <Ruler size={14} />
          Dimensions
        </button>

        {/* <button
          type="button"
          onClick={handleExport}
          style={{ ...btnBase, background: "#F3F6FB", color: "#14479E" }}
        >
          <Download size={14} />
          Export
        </button> */}

        <button
          type="button"
          onClick={handleFullscreenToggle}
          title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            height: 36,
            borderRadius: 8,
            border: "none",
            background: "#F3F6FB",
            color: "#14479E",
            cursor: "pointer",
          }}
        >
          {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
        </button>
      </div>

      {/* ── Materials popup ────────────────────────────────────────────── */}
      {materialsOpen && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "rgba(0,0,0,0.35)",
            zIndex: 20,
          }}
          onClick={() => setMaterialsOpen(false)}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: 14,
              padding: "24px 28px",
              minWidth: 300,
              maxWidth: 380,
              boxShadow: "0 20px 60px rgba(0,0,0,0.18)",
              fontFamily: "Inter, Roboto, sans-serif",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: "#111827" }}>
                  Materials Summary
                </div>
                <div style={{ fontSize: 12, color: "#6B7280", marginTop: 2 }}>
                  Based on {count} selected module{count !== 1 ? "s" : ""}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMaterialsOpen(false)}
                style={{ background: "none", border: "none", cursor: "pointer", padding: 4, color: "#6B7280", lineHeight: 1 }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            {[
              { label: "BLL Base Modules", value: materials.modules,   color: "#7B8FA8", desc: "Main structural body units" },
              { label: "LW Long Walls",    value: materials.longWalls, color: "#8A9EBC", desc: "North / South perimeter panels" },
              { label: "EW End Walls",     value: materials.endWalls,  color: "#8A9EBC", desc: "East / West perimeter panels" },
            ].map((row, i, arr) => (
              <div
                key={row.label}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "11px 0",
                  borderBottom: i < arr.length - 1 ? "1px solid #F3F4F6" : "none",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 10, height: 10, borderRadius: 2, background: row.color, flexShrink: 0 }} />
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 500, color: "#111827" }}>{row.label}</div>
                    <div style={{ fontSize: 11, color: "#9CA3AF", marginTop: 1 }}>{row.desc}</div>
                  </div>
                </div>
                <div style={{ fontSize: 20, fontWeight: 700, color: "#0B5CFF", minWidth: 40, textAlign: "right" }}>
                  {row.value}
                </div>
              </div>
            ))}

            <div
              style={{
                marginTop: 14,
                padding: "12px 14px",
                background: "#F0F5FF",
                borderRadius: 8,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ fontSize: 13, fontWeight: 600, color: "#1D4ED8" }}>Total Wall Panels</span>
              <span style={{ fontSize: 20, fontWeight: 700, color: "#0B5CFF" }}>{materials.totalWalls}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
