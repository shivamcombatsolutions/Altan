import {
  Suspense,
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
import { any } from "prop-types";

const DEFAULT_PIPE_DIAMETER_MM = 150;
const PIPE_DIAMETER_OPTIONS = [
  100, 150, 225, 300, 375, 450, 525, 600, 750, 900, 1050,
];

interface Tank3DProps {
  rows: number;
  columns: number;
  stacks: number;
  length: number;
  width: number;
  height: number;
  backfillDepth: number;
  inletCount?: number;
  outletCount?: number;
  inletPlacements?: PipePlacement[];
  outletPlacements?: PipePlacement[];
  manholeCount?: number;
  manholePlacements?: PipePlacement[];
  onPipeOffsetChange?: (
    type: "inlet" | "outlet" | "manhole",
    id: string,
    offsetMeters: number,
  ) => void;
  onPipeCrossOffsetChange?: (
    type: "inlet" | "outlet" | "manhole",
    id: string,
    crossOffsetMeters: number,
  ) => void;
  onPipeVerticalOffsetChange?: (
    type: "inlet" | "outlet" | "manhole",
    id: string,
    verticalOffsetMeters: number,
  ) => void;
  onPipeSideChange?: (
    type: "inlet" | "outlet" | "manhole",
    id: string,
    side: PipePlacementSide,
  ) => void;
  onPipeDiameterChange?: (
    type: "inlet" | "outlet" | "manhole",
    id: string,
    diameterMm: number,
  ) => void;
  onPipeInvertLevelChange?: (
    type: "inlet" | "outlet" | "manhole",
    id: string,
    invert_level: number,
  ) => void;
  suspendDimensionLabels?: boolean;
  geometryLabels?: {
    finishedSurfaceLevelMm?: number | null;
    outletInvertLevelMm?: number | null;
    minimumCoverDepthMm?: number | null;
    coverDepthMm?: number | null;
    stackLengthMm?: number | null;
    stackNumber?: string | null;
    /** Depth from FSL down to the outlet invert (used for OIL and min IIL). mm */
    availableDepthToInvertMm?: number | null;
    /** Top clearance from FSL to the top edge of tank (used for max IIL). mm */
    topClearanceMm?: number | null;
    availableDepthToInvertAz: number;
  } | null;
  actionButtons?: React.ReactNode;
}

type PreparedAsset = {
  scene: THREE.Group;
  scale: number;
  width: number;
  height: number;
  depth: number;
  offset: [number, number, number];
};

type EcocubeAssets = {
  preparedBottom: PreparedAsset;
  preparedTop: PreparedAsset;
  preparedHalfModule: PreparedAsset;
  preparedSidePlate: PreparedAsset;
  preparedInlet: PreparedAsset;
  preparedManholeRound: PreparedAsset;
  preparedManholeRectangular: PreparedAsset;
  sidePlateX: number;
  sidePlateZ: number;
};

type ModuleSide = "north" | "south" | "east" | "west";

const MODULE_MODEL_PATH = "/models/ecocube-bottom.glb";
const MODULE_HALF_MODEL_PATH = "/models/ecocube-bottom.glb";
const MODULE_SIDE_PLATE_PATH = "/models/side-plate-full-height.glb";
const INLET_MODEL_PATH = "/models/inlet.glb";
const MANHOLE_ROUND_MODEL_PATH = "/models/round-Manhole.glb";
const MANHOLE_RECTANGULAR_MODEL_PATH = "/models/rectangular-PIT900x900.glb";
const MODULE_TARGET_SIZE = 2.2;
const BOTTOM_ROTATION: [number, number, number] = [0, 0, 0];
const TOP_ROTATION: [number, number, number] = [Math.PI, Math.PI, 0];
const HALF_MODULE_ROTATION: [number, number, number] = [Math.PI, Math.PI, 0];
const SIDE_PLATE_ROTATION: [number, number, number] = [
  Math.PI / 2,
  Math.PI,
  Math.PI,
];
const INLET_ROTATION: [number, number, number] = [0, Math.PI / 2, 0];
// const MANHOLE_ROTATION: [number, number, number] = [0, 0, 0];
const MANHOLE_ROUND_ROTATION: [number, number, number] = [Math.PI / 2, 0, 0];
const MANHOLE_RECTANGULAR_ROTATION: [number, number, number] = [0, 0, 0];
const SIDE_PLATE_Z_OFFSET = -0.08;
const MODULE_SPACING_X = 2.2;
const MODULE_SPACING_Z = 2.2;
const MODULE_STACK_HEIGHT = 1.5;
const MODULE_HALF_STACK_HEIGHT = MODULE_STACK_HEIGHT / 2;
const PLACEMENT_SPACING_METERS = 1.5;
const PLACEMENT_SLOT_TOLERANCE_METERS = 0.08;

function resetPageHorizontalScroll() {
  const scrollingElement = document.scrollingElement;

  scrollingElement?.scrollTo({
    top: scrollingElement.scrollTop,
    left: 0,
  });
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

function usePreparedModel(
  scene: THREE.Group,
  targetSize: number,
  rotation: [number, number, number],
  anchor: "bottom" | "top" = "bottom",
): PreparedAsset {
  return useMemo(() => {
    const clonedScene = scene.clone(true);
    clonedScene.rotation.copy(new Euler(...rotation));
    clonedScene.updateMatrixWorld(true);

    const bounds = new Box3().setFromObject(clonedScene);
    const size = new Vector3();
    const center = new Vector3();

    bounds.getSize(size);
    bounds.getCenter(center);

    const maxDimension = Math.max(size.x, size.y, size.z) || 1;
    const scale = targetSize / maxDimension;
    const anchorY =
      anchor === "top" ? -bounds.max.y * scale : -bounds.min.y * scale;

    return {
      scene: clonedScene,
      scale,
      width: size.x * scale,
      height: size.y * scale,
      depth: size.z * scale,
      offset: [-center.x * scale, anchorY, -center.z * scale],
    };
  }, [anchor, rotation, scene, targetSize]);
}

function PreparedModel({
  prepared,
  position = [0, 0, 0],
  color = "#B0B7C3",
  opacity = 1,
}: {
  prepared: PreparedAsset;
  position?: [number, number, number];
  color?: string;
  opacity?: number;
}) {
  const object = useMemo(() => prepared.scene.clone(true), [prepared.scene]);

  useEffect(() => {
    object.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const baseMaterial = Array.isArray(mesh.material)
          ? mesh.material[0]
          : mesh.material;
        const material = (
          baseMaterial as THREE.Material
        ).clone() as THREE.MeshStandardMaterial;
        material.color = new THREE.Color(color);
        material.roughness = 0.65;
        material.metalness = 0.12;
        material.transparent = opacity < 1;
        material.opacity = opacity;
        mesh.material = material;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
  }, [color, object, opacity]);

  return (
    <group position={position}>
      <primitive
        object={object}
        scale={[prepared.scale, prepared.scale, prepared.scale]}
        position={prepared.offset}
      />
    </group>
  );
}

function useEcocubeAssets() {
  const bottomHalf = useGLTF(MODULE_MODEL_PATH);
  const halfModule = useGLTF(MODULE_HALF_MODEL_PATH);
  const sidePlate = useGLTF(MODULE_SIDE_PLATE_PATH);
  const inlet = useGLTF(INLET_MODEL_PATH);
  const manholeRound = useGLTF(MANHOLE_ROUND_MODEL_PATH);
  const manholeRectangular = useGLTF(MANHOLE_RECTANGULAR_MODEL_PATH);

  const preparedBottom = usePreparedModel(
    bottomHalf.scene,
    MODULE_TARGET_SIZE,
    BOTTOM_ROTATION,
    "bottom",
  );
  const preparedTop = usePreparedModel(
    bottomHalf.scene,
    MODULE_TARGET_SIZE,
    TOP_ROTATION,
    "top",
  );
  const preparedHalfModule = usePreparedModel(
    halfModule.scene,
    MODULE_TARGET_SIZE,
    HALF_MODULE_ROTATION,
    "bottom",
  );
  const preparedSidePlate = usePreparedModel(
    sidePlate.scene,
    MODULE_TARGET_SIZE,
    SIDE_PLATE_ROTATION,
    "bottom",
  );
  const preparedInlet = usePreparedModel(
    inlet.scene,
    MODULE_TARGET_SIZE,
    INLET_ROTATION,
    "bottom",
  );
  const preparedManholeRound = usePreparedModel(
    manholeRound.scene,
    MODULE_TARGET_SIZE * 0.65,
    MANHOLE_ROUND_ROTATION,
    "bottom",
  );
  const preparedManholeRectangular = usePreparedModel(
    manholeRectangular.scene,
    MODULE_TARGET_SIZE * 0.65,
    MANHOLE_RECTANGULAR_ROTATION,
    "bottom",
  );

  return useMemo(() => {
    const sidePlateX =
      preparedBottom.width / 2 +
      preparedSidePlate.depth / 2 +
      SIDE_PLATE_Z_OFFSET;
    const sidePlateZ =
      preparedBottom.depth / 2 +
      preparedSidePlate.depth / 2 +
      SIDE_PLATE_Z_OFFSET;

    return {
      preparedBottom,
      preparedHalfModule,
      preparedTop,
      preparedSidePlate,
      preparedInlet,
      preparedManholeRound,
      preparedManholeRectangular,
      sidePlateX,
      sidePlateZ,
    } as EcocubeAssets;
  }, [
    preparedBottom,
    preparedHalfModule,
    preparedInlet,
    preparedManholeRound,
    preparedManholeRectangular,
    preparedSidePlate,
    preparedTop,
  ]);
}

function SidePlate({
  side,
  assets,
  color,
  heightScale = 1,
}: {
  side: ModuleSide;
  assets: EcocubeAssets;
  color: string;
  heightScale?: number;
}) {
  const config = useMemo(() => {
    switch (side) {
      case "north":
        return {
          position: [0, 0, -assets.sidePlateZ] as [number, number, number],
          rotation: [0, Math.PI, 0] as [number, number, number],
        };
      case "east":
        return {
          position: [assets.sidePlateX, 0, 0] as [number, number, number],
          rotation: [0, Math.PI / 2, 0] as [number, number, number],
        };
      case "west":
        return {
          position: [-assets.sidePlateX, 0, 0] as [number, number, number],
          rotation: [0, -Math.PI / 2, 0] as [number, number, number],
        };
      case "south":
      default:
        return {
          position: [0, 0, assets.sidePlateZ] as [number, number, number],
          rotation: [0, 0, 0] as [number, number, number],
        };
    }
  }, [assets, side]);

  return (
    <group
      position={config.position}
      rotation={config.rotation}
      scale={[1, heightScale, 1]}
    >
      <PreparedModel prepared={assets.preparedSidePlate} color={color} />
    </group>
  );
}

function EcocubeUnit({
  position,
  isCutaway,
  assets,
  visibleSides,
  layerKind = "full",
}: {
  position: [number, number, number];
  isCutaway: boolean;
  assets: EcocubeAssets;
  visibleSides: ModuleSide[];
  layerKind?: "full" | "half";
}) {
  const moduleColor = isCutaway ? "#555555" : "#383838";
  const sidePlateColor = isCutaway ? "#444444" : "#2C2C2C";
  const isHalfLayer = layerKind === "half";

  return (
    <group position={position}>
      {isHalfLayer ? (
        <PreparedModel
          prepared={assets.preparedHalfModule}
          position={[0, 0, 0]}
          color={moduleColor}
        />
      ) : (
        <>
          <PreparedModel
            prepared={assets.preparedBottom}
            position={[0, 0, 0]}
            color={moduleColor}
          />
          <PreparedModel
            prepared={assets.preparedTop}
            position={[0, MODULE_STACK_HEIGHT, 0]}
            color={moduleColor}
          />
        </>
      )}
      {visibleSides.map((side) => (
        <SidePlate
          key={side}
          side={side}
          assets={assets}
          color={sidePlateColor}
          heightScale={isHalfLayer ? 0.5 : 1}
        />
      ))}
    </group>
  );
}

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
          boxShadow: "0 4px 12px rgba(11, 92, 255, 0.12)",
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

function DimensionElbowCallout({
  points,
  labelPosition,
  label,
}: {
  points: Array<[number, number, number]>;
  labelPosition: [number, number, number];
  label: string;
}) {
  return (
    <>
      <Line points={points} color="#1F2937" lineWidth={1.5} />
      <DimensionLabel position={labelPosition} label={label} />
    </>
  );
}

function parseStackCount(stackNumber?: string | null) {
  const normalized = String(stackNumber || "").toLowerCase();
  const namedStackCount = normalized.includes("single")
    ? 1
    : normalized.includes("double")
      ? 2
      : normalized.includes("triple")
        ? 3
        : normalized.includes("quad")
          ? 4
          : normalized.includes("quint")
            ? 5
            : 0;

  if (namedStackCount > 0) {
    return namedStackCount + (normalized.includes("half") ? 0.5 : 0);
  }

  const numericMatch = normalized.match(/\d+(?:\.\d+)?/);
  if (numericMatch) return Number(numericMatch[0]);
  if (normalized.includes("half")) return 0.5;
  return 0;
}

function getNormalizedLayerCount(layerCount: number) {
  const numericLayerCount =
    Number.isFinite(layerCount) && layerCount > 0 ? layerCount : 1;

  return Math.max(0.5, Math.round(numericLayerCount * 2) / 2);
}

function hasHalfLayer(layerCount: number) {
  return getNormalizedLayerCount(layerCount) % 1 !== 0;
}

function getLayerStackHeight(layerCount: number) {
  const normalizedLayerCount = getNormalizedLayerCount(layerCount);
  const fullLayerCount = Math.floor(normalizedLayerCount);

  return (
    fullLayerCount * MODULE_STACK_HEIGHT +
    (hasHalfLayer(normalizedLayerCount) ? MODULE_HALF_STACK_HEIGHT : 0)
  );
}

function getLayerSegments(layerCount: number) {
  const normalizedLayerCount = getNormalizedLayerCount(layerCount);
  const fullLayerCount = Math.floor(normalizedLayerCount);
  const segments: Array<{
    key: string;
    kind: "full" | "half";
    y: number;
  }> = Array.from({ length: fullLayerCount }, (_, layerIndex) => ({
    key: `full-${layerIndex}`,
    kind: "full",
    y: layerIndex * MODULE_STACK_HEIGHT,
  }));

  if (hasHalfLayer(normalizedLayerCount)) {
    segments.push({
      key: `half-${fullLayerCount}`,
      kind: "half",
      y: fullLayerCount * MODULE_STACK_HEIGHT,
    });
  }

  return segments;
}

function getDefaultOffsets(
  count: number,
  axisLengthMeters: number,
  minSpacingMeters = PLACEMENT_SPACING_METERS,
) {
  const normalizedCount = Math.max(0, Math.floor(count));

  if (normalizedCount <= 0) {
    return [];
  }

  if (normalizedCount === 1) {
    return [0];
  }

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
  physicalLengthMeters: number,
  physicalWidthMeters: number,
) {
  switch (side) {
    case "east":
    case "west":
      return physicalWidthMeters;
    case "north":
    case "south":
    case "top":
    default:
      return physicalLengthMeters;
  }
}

function approxEqual(
  a: number,
  b: number,
  tolerance = PLACEMENT_SLOT_TOLERANCE_METERS,
) {
  return Math.abs(a - b) <= tolerance;
}

function getOrderedOffsetCandidates(
  targetCount: number,
  axisLengthMeters: number,
) {
  const count = Math.max(1, Math.floor(targetCount));
  const denseCount = Math.max(count + 4, 5);
  const seen = new Set<string>();
  const candidates: number[] = [];
  const orderByCenter = (values: number[]) =>
    [...values].sort((a, b) => Math.abs(a) - Math.abs(b) || b - a);

  [
    ...orderByCenter(getDefaultOffsets(count, axisLengthMeters)),
    ...orderByCenter([0, ...getDefaultOffsets(denseCount, axisLengthMeters)]),
  ].forEach((value) => {
    const roundedValue = Number(value.toFixed(3));
    const key = roundedValue.toFixed(3);

    if (!seen.has(key)) {
      seen.add(key);
      candidates.push(roundedValue);
    }
  });

  return candidates;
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
  physicalLengthMeters: number,
  physicalWidthMeters: number,
  targetCount: number,
) {
  const axisLength = getAxisLengthForSide(
    side,
    physicalLengthMeters,
    physicalWidthMeters,
  );
  const candidates = getOrderedOffsetCandidates(targetCount, axisLength);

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
) {
  let vOffset = slot.verticalOffsetMeters;
  if (vOffset === 0 && side !== "top") {
    if (prefix === "inlet") vOffset = 999;
    else if (prefix === "outlet") vOffset = -999;
  }

  return {
    id: `${prefix}-${index + 1}`,
    side,
    offsetMeters: slot.offsetMeters,
    crossOffsetMeters: slot.crossOffsetMeters,
    verticalOffsetMeters: vOffset,
    diameterMm: DEFAULT_PIPE_DIAMETER_MM,
    shape: "round" as const,
  };
}

function normalizeExistingPlacement(
  placement: PipePlacement,
  index: number,
  prefix: "inlet" | "outlet" | "manhole",
  defaultSide: PipePlacementSide,
) {
  let vOffset = placement.verticalOffsetMeters ?? 0;
  if (vOffset === 0 && (placement.side || defaultSide) !== "top") {
    if (prefix === "inlet") vOffset = 999;
    else if (prefix === "outlet") vOffset = -999;
  }

  return {
    id: placement.id || `${prefix}-${index + 1}`,
    side: prefix === "manhole" ? "top" : placement.side || defaultSide,
    offsetMeters: placement.offsetMeters ?? 0,
    crossOffsetMeters: placement.crossOffsetMeters ?? 0,
    verticalOffsetMeters: vOffset,
    diameterMm: Number.isFinite(Number(placement.diameterMm))
      ? Number(placement.diameterMm)
      : DEFAULT_PIPE_DIAMETER_MM,
    invert_level: Number.isFinite(Number(placement.invert_level))
      ? Number(placement.invert_level)
      : 0,
    shape: placement.shape ?? "round",
  };
}

function buildGeneratedPlacements(
  count: number,
  prefix: "inlet" | "outlet" | "manhole",
  defaultSide: PipePlacementSide,
  physicalLengthMeters: number,
  physicalWidthMeters: number,
) {
  const axisLength = getAxisLengthForSide(
    defaultSide,
    physicalLengthMeters,
    physicalWidthMeters,
  );

  return getDefaultOffsets(count, axisLength).map((offsetMeters, index) =>
    buildPlacement(prefix, index, defaultSide, {
      offsetMeters,
      crossOffsetMeters: 0,
      verticalOffsetMeters: 0,
    }),
  );
}

function syncPlacements(
  existing: PipePlacement[],
  count: number,
  prefix: "inlet" | "outlet" | "manhole",
  defaultSide: PipePlacementSide,
  physicalLengthMeters: number,
  physicalWidthMeters: number,
) {
  const normalizedCount = Math.max(0, Math.floor(count));

  if (normalizedCount === 0) {
    return [];
  }

  if (existing.length === 0) {
    return buildGeneratedPlacements(
      normalizedCount,
      prefix,
      defaultSide,
      physicalLengthMeters,
      physicalWidthMeters,
    );
  }

  const next = existing
    .slice(0, normalizedCount)
    .map((placement, index) =>
      normalizeExistingPlacement(placement, index, prefix, defaultSide),
    );

  while (next.length < normalizedCount) {
    const slot = getAvailablePlacementSlot(
      defaultSide,
      next,
      physicalLengthMeters,
      physicalWidthMeters,
      normalizedCount,
    );
    next.push(buildPlacement(prefix, next.length, defaultSide, slot));
  }

  return next;
}
function PipeAttachment({
  prepared,
  position,
  rotation,
  color,
  opacity = 1,
  label,
  scale,
  isSelected,
  showLabel,
  onSelect,
  onDragStart,
  onDrag,
  onDragEnd,
}: {
  prepared: PreparedAsset;
  position: [number, number, number];
  rotation: [number, number, number];
  color: string;
  opacity?: number;
  label: string;
  scale?: [number, number, number];
  isSelected: boolean;
  showLabel: boolean;
  onSelect: () => void;
  onDragStart: () => void;
  onDrag: (point: THREE.Vector3) => void;
  onDragEnd: () => void;
}) {
  return (
    <group
      position={position}
      rotation={rotation}
      scale={scale}
      onClick={(event) => {
        event.stopPropagation();
        onSelect();
      }}
      onPointerDown={(event: any) => {
        event.stopPropagation();
        event.target?.setPointerCapture?.(event.pointerId);
        onSelect();
        onDragStart();
      }}
      onPointerMove={(event) => {
        event.stopPropagation();
        onDrag(event.point.clone());
      }}
      onPointerUp={(event: any) => {
        event.stopPropagation();
        event.target?.releasePointerCapture?.(event.pointerId);
        onDragEnd();
      }}
    >
      <PreparedModel prepared={prepared} color={color} opacity={opacity} />
      {showLabel && (
        <Html
          position={[0, prepared.height * 0.6 + 0.5 / (scale?.[1] || 1), 0]}
          center
          distanceFactor={15}
          zIndexRange={[100, 0]}
          style={{ pointerEvents: "none" }}
        >
          <div
            style={{
              background: isSelected
                ? "rgba(11,92,255,0.96)"
                : "rgba(255,255,255,0.96)",
              border: "1px solid rgba(11,92,255,0.35)",
              borderRadius: 6,
              color: isSelected ? "#FFFFFF" : "#0B5CFF",
              fontSize: 11,
              fontWeight: 700,
              padding: "4px 8px",
              whiteSpace: "nowrap",
              boxShadow: "0 4px 12px rgba(11, 92, 255, 0.12)",
              userSelect: "none",
            }}
          >
            {label}
          </div>
        </Html>
      )}
    </group>
  );
}

function EcocubeAssembly({
  rows,
  columns,
  stacks,
  length,
  width,
  height,
  backfillDepth,
  inletCount = 0,
  outletCount = 0,
  inletPlacements = [],
  outletPlacements = [],
  manholeCount = 0,
  manholePlacements = [],
  selectedPipe,
  draggingPipeId,
  onPipeSelect,
  onPipeDragStart,
  onPipeDragEnd,
  onPipeOffsetChange,
  onPipeVerticalOffsetChange,
  onPipeCrossOffsetChange,
  onPipeInvertLevelChange,
  suspendDimensionLabels = false,
  geometryLabels,
  showDimensions,
  showCutaway,
  assets,
}: Tank3DProps & {
  showDimensions: boolean;
  showCutaway: boolean;
  assets: EcocubeAssets;
  selectedPipe: { type: "inlet" | "outlet" | "manhole"; id: string } | null;
  draggingPipeId: string | null;
  onPipeSelect: (type: "inlet" | "outlet" | "manhole", id: string) => void;
  onPipeDragStart: (id: string) => void;
  onPipeDragEnd: () => void;
  onPipeVerticalOffsetChange?: (
    type: "inlet" | "outlet" | "manhole",
    id: string,
    verticalOffsetMeters: number,
  ) => void;
  onPipeOffsetChange?: (
    type: "inlet" | "outlet" | "manhole",
    id: string,
    offsetMeters: number,
  ) => void;
  onPipeCrossOffsetChange?: (
    type: "inlet" | "outlet" | "manhole",
    id: string,
    crossOffsetMeters: number,
  ) => void;
}) {
  const layerSegments = useMemo(() => getLayerSegments(stacks), [stacks]);
  const modules = useMemo(() => {
    const items = [];

    layerSegments.forEach((layer, layerIndex) => {
      for (let rowIndex = 0; rowIndex < rows; rowIndex += 1) {
        for (let columnIndex = 0; columnIndex < columns; columnIndex += 1) {
          const x =
            columnIndex * MODULE_SPACING_X -
            ((columns - 1) * MODULE_SPACING_X) / 2;
          const y = layer.y;
          const z =
            rowIndex * MODULE_SPACING_Z - ((rows - 1) * MODULE_SPACING_Z) / 2;
          const isCutaway =
            showCutaway &&
            columnIndex === 0 &&
            layerIndex === layerSegments.length - 1;
          const visibleSides: ModuleSide[] = [];

          if (rowIndex === 0) {
            visibleSides.push("north");
          }
          if (rowIndex === rows - 1) {
            visibleSides.push("south");
          }
          if (columnIndex === 0) {
            visibleSides.push("west");
          }
          if (columnIndex === columns - 1) {
            visibleSides.push("east");
          }

          items.push(
            <EcocubeUnit
              key={`module-${layer.key}-${rowIndex}-${columnIndex}`}
              position={[x, y, z]}
              isCutaway={isCutaway}
              assets={assets}
              visibleSides={visibleSides}
              layerKind={layer.kind}
            />,
          );
        }
      }
    });

    return items;
  }, [assets, columns, layerSegments, rows, showCutaway]);

  const moduleSceneWidth = columns * MODULE_SPACING_X;
  const moduleSceneDepth = rows * MODULE_SPACING_Z;
  const footprintWidth = moduleSceneWidth + 1.5;
  const footprintDepth = moduleSceneDepth + 1.2;
  const stackTopY = getLayerStackHeight(stacks);
  const moduleTop =
    stackTopY <= MODULE_HALF_STACK_HEIGHT
      ? stackTopY
      : stackTopY - MODULE_STACK_HEIGHT * 0.45;
  const pipeCenterY = Math.min(moduleTop * 0.55, MODULE_STACK_HEIGHT * 0.72);
  const physicalWidthMeters = Math.max(width / 1000, 1);
  const physicalLengthMeters = Math.max(length / 1000, 1);
  const sceneUnitsPerLengthMeter = moduleSceneWidth / physicalLengthMeters;
  const sceneUnitsPerWidthMeter = moduleSceneDepth / physicalWidthMeters;
  const pipeRadius = assets.preparedInlet.height / 2;
  const pipeHalfHeight = assets.preparedInlet.height / 2;
  const pipeTopClearance = 0.2;

  const getVerticalOffsetRange = (diameterScale: number) => {
    const sceneRadius = pipeRadius * diameterScale;
    const minOffset = sceneRadius - pipeCenterY;
    const maxOffset = stackTopY - sceneRadius - pipeCenterY;
    return {
      min: minOffset,
      max: Math.max(maxOffset, minOffset),
    };
  };

  const clamp = (value: number, min: number, max: number) =>
    Math.min(max, Math.max(min, value));

  const normalizedInletPlacements = syncPlacements(
    inletPlacements,
    inletCount,
    "inlet",
    "west",
    physicalLengthMeters,
    physicalWidthMeters,
  );
  const normalizedOutletPlacements = syncPlacements(
    outletPlacements,
    outletCount,
    "outlet",
    "east",
    physicalLengthMeters,
    physicalWidthMeters,
  );
  const normalizedManholePlacements = syncPlacements(
    manholePlacements,
    manholeCount,
    "manhole",
    "top",
    physicalLengthMeters,
    physicalWidthMeters,
  );

  const getDiameterScale = (placement: PipePlacement) => {
    const diameterMm = Number.isFinite(Number(placement.diameterMm))
      ? Number(placement.diameterMm)
      : DEFAULT_PIPE_DIAMETER_MM;
    const diameterMeters = diameterMm / 1000;
    const sceneUnitsPerMeter = MODULE_STACK_HEIGHT / 0.78;
    const sceneDiameter = diameterMeters * sceneUnitsPerMeter;
    const modelDiameter = Math.max(assets.preparedInlet.height, 0.001);
    return Math.max(0.05, sceneDiameter / modelDiameter);
  };

  const getClampedOffset = (
    side: PipePlacementSide,
    offsetMeters: number,
    diameterScale = 1,
    radius = pipeRadius,
  ) => {
    const margin =
      (radius * diameterScale) /
      (side === "east" || side === "west"
        ? sceneUnitsPerWidthMeter
        : sceneUnitsPerLengthMeter) +
      0.05;
    return side === "east" || side === "west"
      ? clamp(
        offsetMeters,
        -physicalWidthMeters / 2 + margin,
        physicalWidthMeters / 2 - margin,
      )
      : clamp(
        offsetMeters,
        -physicalLengthMeters / 2 + margin,
        physicalLengthMeters / 2 - margin,
      );
  };

  const getClampedCrossOffset = (
    crossOffsetMeters: number,
    diameterScale = 1,
    radius = pipeRadius,
  ) => {
    const margin = (radius * diameterScale) / sceneUnitsPerWidthMeter + 0.4;
    return clamp(
      crossOffsetMeters,
      -physicalWidthMeters / 2 + margin,
      physicalWidthMeters / 2 - margin,
    );
  };

  const getPipeTransform = (placement: PipePlacement) => {
    const diameterScale = getDiameterScale(placement);
    const lengthScale = Math.max(diameterScale, 0.8);
    const dynamicFaceClearance = pipeRadius * lengthScale * 0.4;
    const inletOffsetX =
      moduleSceneWidth / 2 + pipeRadius * lengthScale - dynamicFaceClearance;
    const outletOffsetX =
      moduleSceneWidth / 2 + pipeRadius * lengthScale - dynamicFaceClearance;
    const sideOffsetZ =
      moduleSceneDepth / 2 + pipeRadius * lengthScale - dynamicFaceClearance;
    const topY = moduleTop + pipeHalfHeight * lengthScale + pipeTopClearance;

    const offsetMeters = getClampedOffset(
      placement.side,
      placement.offsetMeters ?? 0,
      diameterScale,
    );
    const crossOffsetMeters = getClampedCrossOffset(
      placement.crossOffsetMeters ?? 0,
      diameterScale,
    );
    const { min: placementMinVertical, max: placementMaxVertical } =
      getVerticalOffsetRange(diameterScale);

    let vOffsetRaw = placement.verticalOffsetMeters ?? 0;
    if (placement.id.startsWith("outlet") && placement.side !== "top") {
      vOffsetRaw = placementMinVertical;
    } else if (
      vOffsetRaw >= 999 ||
      (vOffsetRaw === 0 &&
        placement.side !== "top" &&
        placement.id.startsWith("inlet"))
    ) {
      vOffsetRaw = placementMaxVertical;
    } else if (vOffsetRaw <= -999) {
      vOffsetRaw = placementMinVertical;
    }

    vOffsetRaw = clamp(vOffsetRaw, placementMinVertical, placementMaxVertical);
    const verticalOffsetMeters = vOffsetRaw;

    const scale: [number, number, number] = [
      lengthScale,
      diameterScale,
      diameterScale,
    ];
    const sceneRadius = pipeRadius * diameterScale;

    switch (placement.side) {
      case "north":
        return {
          position: [
            offsetMeters * sceneUnitsPerLengthMeter,
            pipeCenterY + verticalOffsetMeters - sceneRadius,
            -sideOffsetZ,
          ] as [number, number, number],
          rotation: [0, Math.PI / 2, 0] as [number, number, number],
          scale,
          offsetMeters,
          verticalOffsetMeters,
        };
      case "south":
        return {
          position: [
            offsetMeters * sceneUnitsPerLengthMeter,
            pipeCenterY + verticalOffsetMeters - sceneRadius,
            sideOffsetZ,
          ] as [number, number, number],
          rotation: [0, -Math.PI / 2, 0] as [number, number, number],
          scale,
          offsetMeters,
          verticalOffsetMeters,
        };
      case "east":
        return {
          position: [
            outletOffsetX,
            pipeCenterY + verticalOffsetMeters - sceneRadius,
            offsetMeters * sceneUnitsPerWidthMeter,
          ] as [number, number, number],
          rotation: [0, Math.PI, 0] as [number, number, number],
          scale,
          offsetMeters,
          verticalOffsetMeters,
        };
      case "top":
        return {
          position: [
            offsetMeters * sceneUnitsPerLengthMeter,
            topY + verticalOffsetMeters,
            crossOffsetMeters * sceneUnitsPerWidthMeter,
          ] as [number, number, number],
          rotation: [Math.PI, 0, Math.PI / 2] as [number, number, number],
          scale,
          offsetMeters,
          crossOffsetMeters,
          verticalOffsetMeters,
        };
      case "west":
      default:
        return {
          position: [
            -inletOffsetX,
            pipeCenterY + verticalOffsetMeters - sceneRadius,
            offsetMeters * sceneUnitsPerWidthMeter,
          ] as [number, number, number],
          rotation: [0, 0, 0] as [number, number, number],
          scale,
          offsetMeters,
          crossOffsetMeters: 0,
          verticalOffsetMeters,
        };
    }
  };

  const getManholeTransform = (placement: PipePlacement) => {
    const preparedManhole =
      placement.shape === "rectangular"
        ? assets.preparedManholeRectangular
        : assets.preparedManholeRound;
    const diameterScale = 1;
    const manholeRadius =
      Math.max(preparedManhole.width, preparedManhole.depth) / 2;
    const offsetMeters = getClampedOffset(
      "top",
      placement.offsetMeters ?? 0,
      diameterScale,
      manholeRadius,
    );
    const crossOffsetMeters = getClampedCrossOffset(
      placement.crossOffsetMeters ?? 0,
      diameterScale,
      manholeRadius,
    );

    return {
      position: [
        offsetMeters * sceneUnitsPerLengthMeter,
        stackTopY,
        crossOffsetMeters * sceneUnitsPerWidthMeter,
      ] as [number, number, number],
      rotation: [0, 0, 0] as [number, number, number],
      offsetMeters,
      crossOffsetMeters,
      verticalOffsetMeters: 0,
      diameterScale,
    };
  };

  const getDraggedOffset = (
    side: PipePlacementSide,
    point: THREE.Vector3,
    diameterScale = 1,
    radius = pipeRadius,
  ) => {
    let rawOffsetMeters = 0;
    let isNS = true;

    if (side === "east" || side === "west") {
      rawOffsetMeters = point.z / sceneUnitsPerWidthMeter;
      isNS = false;
    } else {
      rawOffsetMeters = point.x / sceneUnitsPerLengthMeter;
      isNS = true;
    }

    const plateSize = isNS ? moduleLengthMeters : moduleWidthMeters;
    const plateCount = isNS ? columns : rows;

    const plateIndex = Math.min(
      plateCount - 1,
      Math.max(
        0,
        Math.round(rawOffsetMeters / plateSize + (plateCount - 1) / 2),
      ),
    );

    return (plateIndex - (plateCount - 1) / 2) * plateSize;
  };

  const getDraggedCrossOffset = (
    point: THREE.Vector3,
    diameterScale = 1,
    radius = pipeRadius,
  ) => {
    const rawOffsetMeters = point.z / sceneUnitsPerWidthMeter;
    const plateSize = moduleWidthMeters;
    const plateCount = rows;

    const plateIndex = Math.min(
      plateCount - 1,
      Math.max(
        0,
        Math.round(rawOffsetMeters / plateSize + (plateCount - 1) / 2),
      ),
    );

    return (plateIndex - (plateCount - 1) / 2) * plateSize;
  };

  // ── Engineering calculations ────────────────────────────────────────────────
  // All geometryLabel dimension inputs are in mm; all derived *M values are metres.

  const stackHeightMm =
    geometryLabels?.stackLengthMm ??
    (parseStackCount(geometryLabels?.stackNumber) || stacks) * 780;

  const coverDepthMm = geometryLabels?.coverDepthMm ?? backfillDepth ?? 0;

  const fslMm =
    geometryLabels?.finishedSurfaceLevelMm != null
      ? geometryLabels.finishedSurfaceLevelMm
      : Math.max(
        stackHeightMm + coverDepthMm,
        (geometryLabels?.availableDepthToInvertAz ?? 0) * 1000,
      );

  // FSL in metres
  const fslM = fslMm / 1000;

  // Available depth to invert (metres)
  const availDepthToInvertM =
    geometryLabels?.availableDepthToInvertAz != null
      ? geometryLabels.availableDepthToInvertAz
      : stackHeightMm / 1000;

  // Outlet Invert Level (m) = FSL − availableDepthToInvert
  const outletILM = fslM - availDepthToInvertM;

  // Tank RL (m) (Top of the tank)
  const tankRLM = outletILM + stackHeightMm / 1000;

  // Top clearance (metres)
  const topClearanceM =
    geometryLabels?.topClearanceMm != null
      ? geometryLabels.topClearanceMm / 1000
      : fslM - tankRLM;

  // Manhole Height (mm) = difference in metres × 1000
  const manholeHeightMm = (fslM - tankRLM) * 1000;

  const manholeHeightSceneUnits =
    manholeHeightMm > 0
      ? (manholeHeightMm / (stackHeightMm || 1)) * stackTopY
      : 1;
  // Excavation length (mm)
  const excavationLengthM = length + 1000;

  // Max Inlet IL (m) = FSL − Top Clearance − Pipe Diameter  (highest the inlet can sit)

  const getILFromOffset = (
    vOffset: number,
    diameterScale: number,
    diamMm: number,
  ) => {
    const { min, max } = getVerticalOffsetRange(diameterScale);
    const minIL = outletILM;
    const maxIL = fslM - topClearanceM - diamMm / 1000;
    const t = (vOffset - min) / (max - min || 1);
    return outletILM + t * (maxIL - minIL);
  };

  const getInletILFromPlacement = (pipe: PipePlacement) => {
    const diamMm = Number.isFinite(Number(pipe.diameterMm))
      ? Number(pipe.diameterMm)
      : DEFAULT_PIPE_DIAMETER_MM;
    const diameterScale = getDiameterScale(pipe);
    const { min, max } = getVerticalOffsetRange(diameterScale);

    let vOffsetRaw = pipe.verticalOffsetMeters ?? 0;
    if (vOffsetRaw >= 999 || (vOffsetRaw === 0 && pipe.side !== "top")) {
      vOffsetRaw = max;
    } else if (vOffsetRaw <= -999) {
      vOffsetRaw = min;
    }
    const vOffset = vOffsetRaw;

    let pipeSceneY = pipeCenterY + vOffset;

    if (pipe.side === "top") {
      const diameterScale = getDiameterScale(pipe);
      const pipeTopClearance = 0.2;
      const topY =
        moduleTop + pipeHalfHeight * diameterScale + pipeTopClearance;
      const pipeSceneY = topY + vOffset;
      const pipeRadM = diamMm / 2000;
      return Number((outletILM + pipeSceneY - pipeRadM).toFixed(3));
    }

    return Number(getILFromOffset(vOffset, diameterScale, diamMm).toFixed(3));
  };

  const getOutletILFromPlacement = (pipe: PipePlacement) => {
    const diamMm = Number.isFinite(Number(pipe.diameterMm))
      ? Number(pipe.diameterMm)
      : DEFAULT_PIPE_DIAMETER_MM;
    const diameterScale = getDiameterScale(pipe);
    const { min, max } = getVerticalOffsetRange(diameterScale);

    let vOffsetRaw = pipe.verticalOffsetMeters ?? 0;
    if (pipe.side !== "top") {
      vOffsetRaw = min;
    }
    const vOffset = vOffsetRaw;

    if (pipe.side === "top") {
      const pipeTopClearance = 0.2;
      const topY =
        moduleTop + pipeHalfHeight * diameterScale + pipeTopClearance;
      const pipeSceneY = topY + vOffset;
      const pipeRadM = diamMm / 2000;
      return Number((outletILM + pipeSceneY - pipeRadM).toFixed(3));
    }

    return Number(getILFromOffset(vOffset, diameterScale, diamMm).toFixed(3));
  };

  // Lowest outlet IL across all outlets (used for 3D pipe colour, not panel validation)
  const minOutletIL = normalizedOutletPlacements.reduce(
    (min, p) => Math.min(min, getOutletILFromPlacement(p)),
    Infinity,
  );

  // Pipe is invalid when its IL is outside [minIL, maxIL] (i.e. goes outside tank edges)
  const isPipeInvalid = (
    pipeType: "inlet" | "outlet" | "manhole",
    pipe: PipePlacement,
  ) => {
    if (pipeType === "manhole" || pipe.side === "top") return false;
    const il =
      pipeType === "inlet"
        ? getInletILFromPlacement(pipe)
        : getOutletILFromPlacement(pipe);
    const diamMm = Number.isFinite(Number(pipe.diameterMm))
      ? Number(pipe.diameterMm)
      : DEFAULT_PIPE_DIAMETER_MM;
    const pipeMinIL = fslM - availDepthToInvertM;
    const pipeMaxIL = fslM - topClearanceM - diamMm / 1000;
    return il < pipeMinIL - 0.001 || il > pipeMaxIL + 0.001;
  };

  // Scene Y coordinate for the FSL line (for RL label)
  // Engineering scale used in showDimens
  return (
    <group>
      <mesh position={[0, -0.22, 0]} receiveShadow>
        <boxGeometry args={[footprintWidth + 0.9, 0.4, footprintDepth + 0.9]} />
        <meshStandardMaterial color="#92785C" roughness={1} />
      </mesh>
      {modules}

      {normalizedInletPlacements.map((pipe) => {
        const transform = getPipeTransform(pipe);
        const diameterScale = getDiameterScale(pipe);
        const invalid = isPipeInvalid("inlet", pipe);
        const il = getInletILFromPlacement(pipe);

        return (
          <PipeAttachment
            key={pipe.id}
            prepared={assets.preparedInlet}
            position={transform.position}
            rotation={transform.rotation}
            scale={transform.scale}
            color={invalid ? "#EF4444" : "#6F7F95"}
            opacity={invalid ? 0.45 : 1}
            label={
              pipe.side === "top"
                ? `Inlet ${pipe.id.split("-").pop()} - top - X ${transform.offsetMeters.toFixed(1)}m - Z ${(transform.crossOffsetMeters ?? 0).toFixed(1)}m${invalid ? " ⚠" : ""}`
                : `Inlet ${pipe.id.split("-").pop()} IL ${il.toFixed(3)}m${invalid ? " ⚠ INVALID" : ""}`
            }
            isSelected={
              selectedPipe?.type === "inlet" && selectedPipe.id === pipe.id
            }
            showLabel={!suspendDimensionLabels && !selectedPipe}
            onSelect={() => onPipeSelect("inlet", pipe.id)}
          // onDragStart={() => onPipeDragStart(pipe.id)}
          // onDrag={(point) => {
          //   if (draggingPipeId !== pipe.id || !onPipeOffsetChange) return;
          //   onPipeOffsetChange(
          //     "inlet",
          //     pipe.id,
          //     getDraggedOffset(pipe.side, point, diameterScale),
          //   );
          //   if (onPipeVerticalOffsetChange) {
          //     const { min, max } = getVerticalOffsetRange(diameterScale);
          //     let newVOffset = clamp(point.y - pipeCenterY, min, max);
          //     if (newVOffset === 0) newVOffset = 0.00001;
          //     onPipeVerticalOffsetChange("inlet", pipe.id, newVOffset);
          //     if (onPipeInvertLevelChange) {
          //       const pipeRadM =
          //         (pipe.diameterMm ?? DEFAULT_PIPE_DIAMETER_MM) / 2000;
          //       const diamMm = Number.isFinite(Number(pipe.diameterMm))
          //         ? Number(pipe.diameterMm)
          //         : DEFAULT_PIPE_DIAMETER_MM;
          //       let newIL: number;
          //       if (pipe.side === "top") {
          //         const pipeTopClearance = 0.2;
          //         const topY =
          //           moduleTop +
          //           pipeHalfHeight * diameterScale +
          //           pipeTopClearance;
          //         const pipeSceneY = topY + newVOffset;
          //         newIL = Number(
          //           (outletILM + pipeSceneY - diamMm / 2000).toFixed(3),
          //         );
          //       } else {
          //         newIL = Number(
          //           getILFromOffset(
          //             newVOffset,
          //             diameterScale,
          //             diamMm,
          //           ).toFixed(3),
          //         );
          //       }
          //       onPipeInvertLevelChange("inlet", pipe.id, newIL);
          //     }
          //   }
          //   if (pipe.side === "top" && onPipeCrossOffsetChange) {
          //     onPipeCrossOffsetChange(
          //       "inlet",
          //       pipe.id,
          //       getDraggedCrossOffset(point, diameterScale),
          //     );
          //   }
          // }}
          // onDragEnd={onPipeDragEnd}
          />
        );
      })}

      {normalizedOutletPlacements.map((pipe) => {
        const transform = getPipeTransform(pipe);
        const diameterScale = getDiameterScale(pipe);
        const outletIL = getOutletILFromPlacement(pipe);
        const invalid = isPipeInvalid("outlet", pipe);
        return (
          <PipeAttachment
            key={pipe.id}
            prepared={assets.preparedInlet}
            position={transform.position}
            rotation={transform.rotation}
            scale={transform.scale}
            color={invalid ? "#EF4444" : "#6F7F95"}
            opacity={invalid ? 0.45 : 1}
            label={
              pipe.side === "top"
                ? `Outlet ${pipe.id.split("-").pop()} - top - X ${transform.offsetMeters.toFixed(1)}m - Z ${(transform.crossOffsetMeters ?? 0).toFixed(1)}m${invalid ? " ⚠" : ""}`
                : `Outlet ${pipe.id.split("-").pop()} IL ${outletIL.toFixed(3)}m${invalid ? " ⚠ INVALID" : ""}`
            }
            isSelected={
              selectedPipe?.type === "outlet" && selectedPipe.id === pipe.id
            }
            showLabel={!suspendDimensionLabels && !selectedPipe}
            onSelect={() => onPipeSelect("outlet", pipe.id)}
          // onDragStart={() => onPipeDragStart(pipe.id)}
          // onDrag={(point) => {
          //   if (draggingPipeId !== pipe.id || !onPipeOffsetChange) return;
          //   onPipeOffsetChange(
          //     "outlet",
          //     pipe.id,
          //     getDraggedOffset(pipe.side, point, diameterScale),
          //   );
          //   if (onPipeVerticalOffsetChange) {
          //     const { min, max } = getVerticalOffsetRange(diameterScale);
          //     let newVOffset = clamp(point.y - pipeCenterY, min, max);
          //     if (newVOffset === 0) newVOffset = 0.00001;
          //     onPipeVerticalOffsetChange("outlet", pipe.id, newVOffset);
          //     if (onPipeInvertLevelChange) {
          //       const diamMm = Number.isFinite(Number(pipe.diameterMm))
          //         ? Number(pipe.diameterMm)
          //         : DEFAULT_PIPE_DIAMETER_MM;
          //       let newIL: number;
          //       if (pipe.side === "top") {
          //         const pipeTopClearance = 0.2;
          //         const topY =
          //           moduleTop +
          //           pipeHalfHeight * diameterScale +
          //           pipeTopClearance;
          //         const pipeSceneY = topY + newVOffset;
          //         newIL = Number(
          //           (outletILM + pipeSceneY - diamMm / 2000).toFixed(3),
          //         );
          //       } else {
          //         newIL = Number(
          //           getILFromOffset(
          //             newVOffset,
          //             diameterScale,
          //             diamMm,
          //           ).toFixed(3),
          //         );
          //       }
          //       onPipeInvertLevelChange("outlet", pipe.id, newIL);
          //     }
          //   }
          //   if (pipe.side === "top" && onPipeCrossOffsetChange) {
          //     onPipeCrossOffsetChange(
          //       "outlet",
          //       pipe.id,
          //       getDraggedCrossOffset(point, diameterScale),
          //     );
          //   }
          // }}
          // onDragEnd={onPipeDragEnd}
          />
        );
      })}

      {normalizedManholePlacements.map((pipe) => {
        const transform = getManholeTransform(pipe);
        const preparedManhole =
          pipe.shape === "rectangular"
            ? assets.preparedManholeRectangular
            : assets.preparedManholeRound;
        // Scale manhole vertically to represent cover depth + tank height
        const manholeYScale = Math.max(
          manholeHeightSceneUnits / preparedManhole.height,
          0.5,
        );

        return (
          <PipeAttachment
            key={pipe.id}
            prepared={preparedManhole}
            position={transform.position}
            rotation={transform.rotation}
            scale={[
              transform.diameterScale,
              manholeYScale,
              transform.diameterScale,
            ]}
            color="#A9AFB8"
            label={`Manhole ${pipe.id.split("-").pop()} ${pipe.shape === "rectangular" ? "(Rect)" : "(Round)"} h=${(manholeHeightMm / 1000).toFixed(3)}m X ${transform.offsetMeters.toFixed(1)}m`}
            isSelected={
              selectedPipe?.type === "manhole" && selectedPipe.id === pipe.id
            }
            showLabel={!suspendDimensionLabels && !selectedPipe}
            onSelect={() => onPipeSelect("manhole", pipe.id)}
          // onDragStart={() => onPipeDragStart(pipe.id)}
          // onDrag={(point) => {
          //   if (draggingPipeId !== pipe.id || !onPipeOffsetChange) return;
          //   const manholeRadius =
          //     Math.max(
          //       preparedManhole.width,
          //       preparedManhole.depth,
          //     ) / 2;
          //   onPipeOffsetChange(
          //     "manhole",
          //     pipe.id,
          //     getDraggedOffset("top", point, 1, manholeRadius),
          //   );
          //   if (onPipeVerticalOffsetChange) {
          //     const { min, max } = getVerticalOffsetRange(1);
          //     onPipeVerticalOffsetChange(
          //       "manhole",
          //       pipe.id,
          //       clamp(point.y - pipeCenterY, min, max),
          //     );
          //   }
          //   if (onPipeCrossOffsetChange) {
          //     const mhRadius =
          //       Math.max(
          //         preparedManhole.width,
          //         preparedManhole.depth,
          //       ) / 2;
          //     onPipeCrossOffsetChange(
          //       "manhole",
          //       pipe.id,
          //       getDraggedCrossOffset(point, 1, mhRadius),
          //     );
          //   }
          // }}
          // onDragEnd={onPipeDragEnd}
          />
        );
      })}

      {showDimensions && (
        <>
          <DimensionCallout
            from={[0, -0.32, moduleSceneDepth / 2]}
            to={[0, -0.6, moduleSceneDepth / 2 + 1.05]}
            label={`${(length / 1000).toFixed(3)} m`}
          />
          {/* Excavation length callout */}
          <DimensionCallout
            from={[0, -0.32, footprintDepth / 2]}
            to={[0, -0.92, footprintDepth / 2 + 0.85]}
            label={`Excav. ${excavationLengthM.toFixed(3)} m`}
          />
          <DimensionCallout
            from={[moduleSceneWidth / 2, -0.32, 0]}
            to={[moduleSceneWidth / 2 + 0.95, -0.6, 0]}
            label={`${(width / 1000).toFixed(3)} m`}
          />
          <DimensionCallout
            from={[
              -moduleSceneWidth / 2,
              moduleTop * 0.5,
              -moduleSceneDepth / 2,
            ]}
            to={[
              -moduleSceneWidth / 2 - 1.0,
              moduleTop * 0.5,
              -moduleSceneDepth / 2 - 0.9,
            ]}
            label={`${(height / 1000).toFixed(3)} m`}
          />
          {!!geometryLabels && (
            <>
              {(() => {
                const gStackHeightMm =
                  geometryLabels.stackLengthMm ??
                  (parseStackCount(geometryLabels.stackNumber) || stacks) * 780;
                const gMmToSceneY =
                  gStackHeightMm > 0 ? stackTopY / gStackHeightMm : 0.002;
                const gCoverDepthMm = geometryLabels.coverDepthMm ?? 0;
                const coverDepthSceneY = gCoverDepthMm * gMmToSceneY;
                const fslY = stackTopY + coverDepthSceneY;
                const edgeX = moduleSceneWidth / 2 + 0.15;
                const edgeZ = -moduleSceneDepth / 2 - 0.15;

                return (
                  <>
                    <Line
                      points={[
                        [edgeX, 0, edgeZ],
                        [edgeX, stackTopY, edgeZ],
                      ]}
                      color="#1F2937"
                      lineWidth={1.5}
                    />
                    <DimensionLabel
                      position={[edgeX + 0.5, stackTopY * 0.5, edgeZ]}
                      label={`Tank Height ${(gStackHeightMm / 1000).toFixed(3)} m`}
                    />

                    {gCoverDepthMm > 0 && (
                      <>
                        <Line
                          points={[
                            [edgeX, stackTopY, edgeZ],
                            [edgeX, fslY, edgeZ],
                          ]}
                          color="#0B5CFF"
                          lineWidth={1.8}
                        />
                        <DimensionLabel
                          position={[
                            edgeX + 0.5,
                            stackTopY + coverDepthSceneY / 2,
                            edgeZ,
                          ]}
                          label={`Cover Depth ${(gCoverDepthMm / 1000).toFixed(3)} m`}
                        />
                        <DimensionElbowCallout
                          points={[
                            [edgeX, fslY, edgeZ],
                            [edgeX + 0.25, fslY + 0.22, edgeZ],
                            [edgeX + 0.8, fslY + 0.22, edgeZ],
                          ]}
                          labelPosition={[edgeX + 1.25, fslY + 0.22, edgeZ]}
                          label={`FSL ${geometryLabels.finishedSurfaceLevelMm != null
                              ? (
                                geometryLabels.finishedSurfaceLevelMm / 1000
                              ).toFixed(3)
                              : (
                                (gStackHeightMm + gCoverDepthMm) /
                                1000
                              ).toFixed(3)
                            } m`}
                        />
                        {/* Tank RL label at FSL */}
                        <DimensionElbowCallout
                          points={[
                            [edgeX, stackTopY, edgeZ],
                            [edgeX + 0.25, stackTopY - 0.15, edgeZ],
                            [edgeX + 0.8, stackTopY - 0.15, edgeZ],
                          ]}
                          labelPosition={[
                            edgeX + 1.25,
                            stackTopY - 0.15,
                            edgeZ,
                          ]}
                          label={`RL ${tankRLM.toFixed(3)} m`}
                        />
                        {/* Manhole height callout */}
                        {manholeCount > 0 && (
                          <DimensionLabel
                            position={[
                              -edgeX - 0.7,
                              fslY - (fslY - stackTopY) / 2,
                              edgeZ,
                            ]}
                            label={`MH Height ${(manholeHeightMm / 1000).toFixed(3)} m`}
                          />
                        )}
                      </>
                    )}

                    {geometryLabels.outletInvertLevelMm != null && (
                      <DimensionElbowCallout
                        points={[
                          [edgeX, 0, edgeZ],
                          [edgeX + 0.25, -0.22, edgeZ],
                          [edgeX + 0.8, -0.22, edgeZ],
                        ]}
                        labelPosition={[edgeX + 1.25, -0.22, edgeZ]}
                        label={`IL ${(geometryLabels.outletInvertLevelMm / 1000).toFixed(3)} m`}
                      />
                    )}
                  </>
                );
              })()}
            </>
          )}
        </>
      )}
    </group>
  );
}

function Scene({
  rows,
  columns,
  stacks,
  length,
  width,
  height,
  backfillDepth,
  inletCount = 0,
  outletCount = 0,
  inletPlacements = [],
  outletPlacements = [],
  manholeCount = 0,
  manholePlacements = [],
  selectedPipe,
  draggingPipeId,
  onPipeSelect,
  onPipeDragStart,
  onPipeDragEnd,
  onPipeVerticalOffsetChange,
  onPipeOffsetChange,
  onPipeCrossOffsetChange,
  showDimensions,
  showCutaway,
  suspendDimensionLabels = false,
  geometryLabels = null,
  onPipeInvertLevelChange,
}: Tank3DProps & {
  showDimensions: boolean;
  showCutaway: boolean;
  selectedPipe: { type: "inlet" | "outlet" | "manhole"; id: string } | null;
  draggingPipeId: string | null;
  onPipeSelect: (type: "inlet" | "outlet" | "manhole", id: string) => void;
  onPipeDragStart: (id: string) => void;
  onPipeDragEnd: () => void;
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
}) {
  const assets = useEcocubeAssets();
  const gridSize = Math.max(
    columns * MODULE_SPACING_X + 8,
    rows * MODULE_SPACING_Z + 8,
    16,
  );
  const cameraConfig = useMemo(() => {
    const footprintWidth = Math.max(columns * MODULE_SPACING_X, 1);
    const footprintDepth = Math.max(rows * MODULE_SPACING_Z, 1);
    const stackHeight = Math.max(getLayerStackHeight(stacks), 1);
    const dominantSpan = Math.max(footprintWidth, footprintDepth);
    const diagonalSpan = Math.sqrt(footprintWidth ** 2 + footprintDepth ** 2);
    const baseDistance = Math.max(11, diagonalSpan * 0.95 + stackHeight * 1.8);

    return {
      position: [
        baseDistance * 0.82,
        Math.max(8, stackHeight * 2.1 + dominantSpan * 0.22),
        baseDistance,
      ] as [number, number, number],
      minDistance: Math.max(5, dominantSpan * 0.28),
      maxDistance: Math.max(36, diagonalSpan * 3.2),
    };
  }, [columns, rows, stacks]);
  const stackHeight = getLayerStackHeight(stacks);

  return (
    <>
      <PerspectiveCamera
        makeDefault
        position={cameraConfig.position}
        fov={42}
      />
      <OrbitControls
        enablePan
        enableZoom
        enableRotate
        target={[0, Math.max(0.8, stackHeight * 0.45), 0]}
        maxPolarAngle={Math.PI / 2.08}
        minDistance={cameraConfig.minDistance}
        maxDistance={cameraConfig.maxDistance}
      />

      <ambientLight intensity={1.3} />
      <directionalLight position={[12, 16, 8]} intensity={1.2} castShadow />
      <directionalLight position={[-10, 8, -6]} intensity={0.55} />

      <EcocubeAssembly
        rows={rows}
        columns={columns}
        stacks={stacks}
        length={length}
        width={width}
        height={height}
        backfillDepth={backfillDepth}
        inletCount={inletCount}
        outletCount={outletCount}
        inletPlacements={inletPlacements}
        outletPlacements={outletPlacements}
        manholeCount={manholeCount}
        manholePlacements={manholePlacements}
        selectedPipe={selectedPipe}
        draggingPipeId={draggingPipeId}
        onPipeSelect={onPipeSelect}
        onPipeDragStart={onPipeDragStart}
        onPipeDragEnd={onPipeDragEnd}
        onPipeOffsetChange={onPipeOffsetChange}
        onPipeCrossOffsetChange={onPipeCrossOffsetChange}
        onPipeVerticalOffsetChange={onPipeVerticalOffsetChange}
        onPipeInvertLevelChange={onPipeInvertLevelChange}
        showDimensions={showDimensions && !suspendDimensionLabels}
        showCutaway={showCutaway}
        assets={assets}
        geometryLabels={geometryLabels}
      />

      <Grid
        args={[gridSize, gridSize]}
        cellSize={1}
        cellThickness={0.55}
        cellColor="#D6DFE8"
        sectionSize={4}
        sectionThickness={1}
        sectionColor="#0B5CFF"
        fadeDistance={36}
        fadeStrength={1}
        position={[0, -0.38, 0]}
      />
    </>
  );
}

function SceneFallback() {
  return (
    <Html center>
      <div
        style={{
          background: "rgba(255,255,255,0.96)",
          borderRadius: 12,
          color: "#0B5CFF",
          fontSize: 14,
          fontWeight: 700,
          padding: "12px 16px",
          boxShadow: "0 10px 30px rgba(0,0,0,0.08)",
        }}
      >
        Loading 3D module assembly...
      </div>
    </Html>
  );
}

type ScreenshotCaptureRef = {
  capture: () => string | null;
};

function ScreenshotCapture({
  captureRef,
}: {
  captureRef: React.RefObject<ScreenshotCaptureRef | null>;
}) {
  const { gl, scene, camera } = useThree();

  useImperativeHandle(captureRef, () => ({
    capture: () => {
      const canvas = gl.domElement;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const origPixelRatio = gl.getPixelRatio();
      const exportPixelRatio = 3;

      gl.setPixelRatio(exportPixelRatio);
      gl.setSize(width, height, false);
      gl.render(scene, camera);
      const dataURL = canvas.toDataURL("image/png");

      gl.setPixelRatio(origPixelRatio);
      gl.setSize(width, height, false);

      return dataURL;
    },
  }));

  return null;
}

function ImmediateCanvasResize({
  targetRef,
  trigger,
}: {
  targetRef: RefObject<HTMLDivElement>;
  trigger: boolean;
}) {
  const setSize = useThree((state) => state.setSize);
  const invalidate = useThree((state) => state.invalidate);

  useLayoutEffect(() => {
    const target = targetRef.current;

    if (!target) {
      return undefined;
    }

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
      if (frameId != null) {
        window.cancelAnimationFrame(frameId);
      }
    };
  }, [invalidate, setSize, targetRef, trigger]);

  return null;
}

export function StormwaterTank3D({
  rows = 4,
  columns = 6,
  stacks = 1,
  length = 8100,
  width = 16150,
  height = 2200,
  backfillDepth = 300,
  inletCount = 1,
  outletCount = 1,
  inletPlacements = [],
  outletPlacements = [],
  manholeCount = 0,
  manholePlacements = [],
  onPipeVerticalOffsetChange,
  onPipeOffsetChange,
  onPipeCrossOffsetChange,
  onPipeSideChange,
  onPipeDiameterChange,
  onPipeInvertLevelChange,
  suspendDimensionLabels = false,
  geometryLabels = null,
  actionButtons,
}: Tank3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const screenshotRef = useRef<ScreenshotCaptureRef>(null);
  const [showCutaway, setShowCutaway] = useState(false);
  const [showDimensions, setShowDimensions] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPipeConfigExpanded, setIsPipeConfigExpanded] = useState(false);
  const [selectedPipe, setSelectedPipe] = useState<{
    type: "inlet" | "outlet" | "manhole";
    id: string;
  } | null>(null);
  const [draggingPipeId, setDraggingPipeId] = useState<string | null>(null);
  const [userInletILRaw, setUserInletILRaw] = useState<string | null>(null);
  const [userInletDepthRaw, setUserInletDepthRaw] = useState<string | null>(
    null,
  );
  const [userOutletILRaw, setUserOutletILRaw] = useState<string | null>(null);
  const [userOutletHeightRaw, setUserOutletHeightRaw] = useState<string | null>(
    null,
  );

  useEffect(() => {
    const handlePointerUp = () => setDraggingPipeId(null);
    window.addEventListener("pointerup", handlePointerUp);
    return () => window.removeEventListener("pointerup", handlePointerUp);
  }, []);

  useEffect(() => {
    if (suspendDimensionLabels || selectedPipe) {
      setShowDimensions(false);
    }
  }, [selectedPipe, suspendDimensionLabels]);

  useEffect(() => {
    if (!selectedPipe) {
      setIsPipeConfigExpanded(false);
    }
    setUserInletILRaw(null);
    setUserInletDepthRaw(null);
    setUserOutletILRaw(null);
    setUserOutletHeightRaw(null);
  }, [selectedPipe]);

  useLayoutEffect(() => {
    const root = document.documentElement;
    const { overflowX: rootOverflowX, overflowY: rootOverflowY } = root.style;
    const { overflowX: bodyOverflowX, overflowY: bodyOverflowY } =
      document.body.style;

    root.style.overflowX = "hidden";
    document.body.style.overflowX = "hidden";

    if (isFullscreen) {
      root.style.overflowY = "hidden";
      document.body.style.overflowY = "hidden";
    }

    return () => {
      root.style.overflowX = rootOverflowX;
      root.style.overflowY = rootOverflowY;
      document.body.style.overflowX = bodyOverflowX;
      document.body.style.overflowY = bodyOverflowY;
    };
  }, [isFullscreen]);

  useEffect(() => {
    if (!isFullscreen) return undefined;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      flushSync(() => setIsFullscreen(false));
      syncPageLayoutAfterFullscreenToggle();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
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
    link.download = "stormwater-tank-3d.png";
    link.click();
  };

  const physicalWidthMeters = Math.max(width / 1000, 1);
  const physicalLengthMeters = Math.max(length / 1000, 1);

  const moduleLengthMeters = physicalLengthMeters / (columns || 1);
  const moduleWidthMeters = physicalWidthMeters / (rows || 1);

  const normalizedInletPlacements = syncPlacements(
    inletPlacements,
    inletCount,
    "inlet",
    "west",
    physicalLengthMeters,
    physicalWidthMeters,
  );
  const normalizedOutletPlacements = syncPlacements(
    outletPlacements,
    outletCount,
    "outlet",
    "east",
    physicalLengthMeters,
    physicalWidthMeters,
  );
  const normalizedManholePlacements = syncPlacements(
    manholePlacements,
    manholeCount,
    "manhole",
    "top",
    physicalLengthMeters,
    physicalWidthMeters,
  );

  const selectedPlacement =
    selectedPipe?.type === "inlet"
      ? (normalizedInletPlacements.find(
        (item) => item.id === selectedPipe.id,
      ) ?? null)
      : selectedPipe?.type === "outlet"
        ? (normalizedOutletPlacements.find(
          (item) => item.id === selectedPipe.id,
        ) ?? null)
        : selectedPipe?.type === "manhole"
          ? (normalizedManholePlacements.find(
            (item) => item.id === selectedPipe.id,
          ) ?? null)
          : null;

  const selectedOffsetMeters = selectedPlacement?.offsetMeters ?? 0;
  const selectedCrossOffsetMeters = selectedPlacement?.crossOffsetMeters ?? 0;
  const selectedDiameterMm = Number.isFinite(
    Number(selectedPlacement?.diameterMm),
  )
    ? Number(selectedPlacement?.diameterMm)
    : DEFAULT_PIPE_DIAMETER_MM;

  const currentManholeCol =
    Math.min(
      columns - 1,
      Math.max(
        0,
        Math.round(
          selectedOffsetMeters / moduleLengthMeters + (columns - 1) / 2,
        ),
      ),
    ) + 1;

  const currentManholeRow =
    Math.min(
      rows - 1,
      Math.max(
        0,
        Math.round(
          selectedCrossOffsetMeters / moduleWidthMeters + (rows - 1) / 2,
        ),
      ),
    ) + 1;

  // ── Engineering IL calculations (UI panel layer) ──────────────────────────
  // All geometryLabel inputs are in mm. Mirror the same formulas as the scene.
  const uiStackHeightMm =
    geometryLabels?.stackLengthMm ??
    (parseStackCount(geometryLabels?.stackNumber) || stacks) * 780;
  const uiCoverDepthMm = geometryLabels?.coverDepthMm ?? backfillDepth ?? 0;
  const uiFslMm =
    geometryLabels?.finishedSurfaceLevelMm != null
      ? geometryLabels.finishedSurfaceLevelMm
      : Math.max(
        uiStackHeightMm + uiCoverDepthMm,
        (geometryLabels?.availableDepthToInvertAz ?? 0) * 1000,
      );
  const uiFslM = uiFslMm / 1000;

  // Available depth to invert (mm → m)
  const uiAvailDepthM =
    geometryLabels?.availableDepthToInvertAz != null
      ? geometryLabels.availableDepthToInvertAz
      : uiStackHeightMm / 1000;

  // Outlet Invert Level (m) = FSL − availableDepthToInvert
  const govOutletILM = uiFslM - uiAvailDepthM;

  // Tank RL (m) = Outlet Invert Level + Stack Height (Top of the tank)
  const uiTankRLM = govOutletILM + uiStackHeightMm / 1000;

  // Top clearance (mm → m)
  const uiTopClearanceM =
    geometryLabels?.topClearanceMm != null
      ? geometryLabels.topClearanceMm / 1000
      : uiFslM - uiTankRLM;

  // Manhole Height (mm) = (FSL − RL) in m → mm
  const uiManholeHeightMm = (uiFslM - uiTankRLM) * 1000;

  // Max IIL (m) = FSL − Top Clearance − Pipe Diameter  (highest the inlet can sit)
  const maxIILM = uiFslM - uiTopClearanceM - selectedDiameterMm / 1000;
  // Min IIL (m) = FSL − Available Depth to Invert      (lowest the inlet can sit)
  const minIILM = uiFslM - uiAvailDepthM;

  // Excavation length (mm)
  const uiExcavationLengthMm = length + 1000;

  const uiStackTopY = getLayerStackHeight(stacks);
  const uiModuleTop =
    uiStackTopY <= MODULE_HALF_STACK_HEIGHT
      ? uiStackTopY
      : uiStackTopY - MODULE_STACK_HEIGHT * 0.45;
  const uiPipeCenterY = Math.min(
    uiModuleTop * 0.55,
    MODULE_STACK_HEIGHT * 0.72,
  );

  const uiModuleSceneWidth = columns * MODULE_SPACING_X;
  const uiSceneUnitsPerWidthMeter =
    uiModuleSceneWidth / Math.max(width / 1000, 1);

  const uiSceneDiameter =
    (selectedDiameterMm / 1000) * (MODULE_STACK_HEIGHT / 0.78);
  const uiSceneRadius = Math.max(0.05, uiSceneDiameter / 2);
  const selectedMinV = uiSceneRadius - uiPipeCenterY;
  const selectedMaxV = uiStackTopY - uiSceneRadius - uiPipeCenterY;

  const clampUi = (value: number, min: number, max: number) =>
    Math.min(max, Math.max(min, value));

  let rawSelectedVOffset = selectedPlacement?.verticalOffsetMeters ?? 0;
  if (selectedPipe?.type === "outlet" && selectedPlacement?.side !== "top") {
    rawSelectedVOffset = selectedMinV;
  } else if (
    rawSelectedVOffset >= 999 ||
    (rawSelectedVOffset === 0 &&
      selectedPlacement?.side !== "top" &&
      selectedPipe?.type === "inlet")
  ) {
    rawSelectedVOffset = selectedMaxV;
  } else if (rawSelectedVOffset <= -999) {
    rawSelectedVOffset = selectedMinV;
  }

  const selectedVerticalOffsetMeters = rawSelectedVOffset;

  // Helper: IL from a pipe's 3D vertical offset
  const calcILFromOffset = (verticalOffsetM: number, diamMm: number) => {
    if (selectedPlacement?.side === "top") {
      const pipeRadM = diamMm / 2000;
      const pipeSceneY = uiModuleTop + 0.2 + verticalOffsetM;
      return Number((govOutletILM + pipeSceneY - pipeRadM).toFixed(3));
    }

    const t =
      (verticalOffsetM - selectedMinV) / (selectedMaxV - selectedMinV || 1);
    const interpolatedIL = minIILM + t * (maxIILM - minIILM);
    return Number(interpolatedIL.toFixed(3));
  };

  const calcOffsetFromIL = (ilM: number, diamMm: number) => {
    if (selectedPlacement?.side === "top") {
      const pipeRadM = diamMm / 2000;
      const pipeSceneY = ilM - govOutletILM + pipeRadM;
      let offset = pipeSceneY - (uiModuleTop + 0.2);
      if (offset === 0) offset = 0.00001;
      return offset;
    }

    const t = (ilM - minIILM) / (maxIILM - minIILM || 1);
    let offset = selectedMinV + t * (selectedMaxV - selectedMinV);
    if (offset === 0) offset = 0.00001;
    return offset;
  };

  const activeInletILStr =
    userInletILRaw !== null
      ? userInletILRaw
      : calcILFromOffset(
        selectedVerticalOffsetMeters,
        selectedDiameterMm,
      ).toFixed(3);
  const activeInletILM = Number(activeInletILStr);

  const activeInletDepthStr =
    userInletDepthRaw !== null
      ? userInletDepthRaw
      : (uiFslM - activeInletILM).toFixed(3);

  const activeOutletILStr =
    userOutletILRaw !== null
      ? userOutletILRaw
      : calcILFromOffset(
        selectedVerticalOffsetMeters,
        selectedDiameterMm,
      ).toFixed(3);
  const activeOutletILM = Number(activeOutletILStr);

  const activeOutletHeightStr =
    userOutletHeightRaw !== null
      ? userOutletHeightRaw
      : (activeOutletILM - govOutletILM).toFixed(3);

  // Validation: inlet IL must be within [minIIL, maxIIL]
  const IL_EPSILON = 0.0005; // half a mm tolerance for float rounding
  const inletILTooLow = activeInletILM < minIILM - IL_EPSILON;
  const inletILTooHigh = activeInletILM > maxIILM + IL_EPSILON;
  const inletILValid =
    selectedPipe?.type !== "inlet" ||
    selectedPlacement?.side === "top" ||
    (!inletILTooLow && !inletILTooHigh);

  const inletILWarning = !inletILValid
    ? inletILTooLow
      ? `Inlet IL (${activeInletILM.toFixed(3)} m) must be ≥ Min IL (${minIILM.toFixed(3)} m) — cannot be below the outlet invert level`
      : `Inlet IL (${activeInletILM.toFixed(3)} m) must be ≤ Max IL (${maxIILM.toFixed(3)} m) — cannot exceed the tank top edge`
    : null;

  const outletILTooLow = activeOutletILM < govOutletILM - IL_EPSILON;
  const outletILTooHigh = activeOutletILM > maxIILM + IL_EPSILON;
  const outletILValid =
    selectedPipe?.type !== "outlet" ||
    selectedPlacement?.side === "top" ||
    (!outletILTooLow && !outletILTooHigh);

  const outletILWarning = !outletILValid
    ? outletILTooLow
      ? `Outlet IL (${activeOutletILM.toFixed(3)} m) must be ≥ Min IL (${govOutletILM.toFixed(3)} m) — cannot be below the tank base`
      : `Outlet IL (${activeOutletILM.toFixed(3)} m) must be ≤ Max IL (${maxIILM.toFixed(3)} m) — cannot exceed the tank top edge`
    : null;

  const selectedTopPipeRadiusMeters = selectedDiameterMm / 1000 / 2;
  const selectedTopPipeCrossRadiusMeters = selectedDiameterMm / 1000 / 2;

  const selectedOffsetLimit = selectedPlacement
    ? selectedPlacement.side === "east" || selectedPlacement.side === "west"
      ? Math.max(
        physicalWidthMeters / 2 - selectedTopPipeRadiusMeters - 0.05,
        0,
      )
      : Math.max(
        physicalLengthMeters / 2 - selectedTopPipeRadiusMeters - 0.05,
        0,
      )
    : 0;

  const selectedTopCrossOffsetLimit = Math.max(
    physicalWidthMeters / 2 - selectedTopPipeCrossRadiusMeters - 0.4,
    0,
  );
  const availablePipeDiameters =
    getNormalizedLayerCount(stacks) <= 1
      ? PIPE_DIAMETER_OPTIONS.filter((diameter) => diameter <= 750)
      : PIPE_DIAMETER_OPTIONS;
  const verticalOffsetMeterLimit = Math.max(height / 1000 / 2 - 0.1, 0.1);

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full overflow-hidden bg-gradient-to-b from-[#F5F9FF] to-[#EAF2FF] ${isFullscreen ? "rounded-none" : "rounded-lg"}`}
      style={{
        maxWidth: "100%",
        minWidth: 0,
        width: isFullscreen ? "100%" : "99%",
        ...(isFullscreen
          ? { height: "100dvh", inset: 0, position: "fixed", zIndex: 1250 }
          : {}),
      }}
    >
      {actionButtons}
      <Canvas
        frameloop="demand"
        dpr={[1, 2]}
        gl={{ antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: true }}
        resize={{ debounce: { scroll: 0, resize: 0 }, offsetSize: true }}
        onPointerMissed={() => setSelectedPipe(null)}
      >
        <ImmediateCanvasResize
          targetRef={containerRef}
          trigger={isFullscreen}
        />
        <ScreenshotCapture captureRef={screenshotRef} />
        <Suspense fallback={<SceneFallback />}>
          <Scene
            rows={rows}
            columns={columns}
            stacks={stacks}
            length={length}
            width={width}
            height={height}
            backfillDepth={backfillDepth}
            inletCount={inletCount}
            outletCount={outletCount}
            inletPlacements={inletPlacements}
            outletPlacements={outletPlacements}
            manholeCount={manholeCount}
            manholePlacements={manholePlacements}
            onPipeVerticalOffsetChange={onPipeVerticalOffsetChange}
            onPipeInvertLevelChange={onPipeInvertLevelChange}
            onPipeOffsetChange={onPipeOffsetChange}
            onPipeCrossOffsetChange={onPipeCrossOffsetChange}
            selectedPipe={selectedPipe}
            draggingPipeId={draggingPipeId}
            onPipeSelect={(type, id) => setSelectedPipe({ type, id })}
            onPipeDragStart={(id) => {
              setDraggingPipeId(id);
              setUserInletILRaw(null);
              setUserInletDepthRaw(null);
              setUserOutletILRaw(null);
              setUserOutletHeightRaw(null);
            }}
            onPipeDragEnd={() => setDraggingPipeId(null)}
            showDimensions={showDimensions}
            showCutaway={showCutaway}
            suspendDimensionLabels={suspendDimensionLabels}
            geometryLabels={geometryLabels}
          />
        </Suspense>
      </Canvas>

      {selectedPipe && selectedPlacement && (
        <div
          className={
            isPipeConfigExpanded
              ? "fixed inset-0 z-[1600] flex items-start justify-center bg-black/40 p-4 backdrop-blur-sm"
              : "absolute right-4 top-4 z-20"
          }
        >
          <div
            className={
              isPipeConfigExpanded
                ? "w-full max-w-lg rounded-2xl border border-white/70 bg-white/98 p-5 shadow-2xl overflow-y-auto max-h-[90vh]"
                : "w-72 rounded-xl border border-white/70 bg-white/95 p-4 shadow-xl backdrop-blur overflow-y-auto max-h-[90vh]"
            }
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="text-sm font-semibold text-[#14479E]">
                {selectedPipe.type === "inlet"
                  ? "Inlet"
                  : selectedPipe.type === "outlet"
                    ? "Outlet"
                    : "Manhole"}{" "}
                Configuration
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsPipeConfigExpanded((prev) => !prev)}
                  className="rounded-md px-2 py-1 text-xs font-semibold text-[#14479E] transition hover:bg-slate-100"
                >
                  {isPipeConfigExpanded ? "Minimize" : "Full view"}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPipe(null)}
                  className="rounded-md px-2 py-1 text-xs font-semibold text-slate-500 transition hover:bg-slate-100"
                >
                  Close
                </button>
              </div>
            </div>

            {(inletILWarning || outletILWarning) && (
              <div className="mb-4 rounded-lg border border-red-300 bg-red-50 px-3 py-2.5 text-xs text-red-700">
                <div className="flex items-start gap-1.5">
                  <span className="mt-px font-bold">⚠</span>
                  <span className="font-medium">
                    {inletILWarning || outletILWarning}
                  </span>
                </div>
              </div>
            )}

            {selectedPipe.type !== "manhole" && (
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-600">
                  {selectedPlacement.side === "north" ||
                    selectedPlacement.side === "south"
                    ? "Column (Left to Right)"
                    : "Row (Back to Front)"}
                </span>
                <select
                  value={
                    selectedPlacement.side === "north" ||
                      selectedPlacement.side === "south"
                      ? Math.min(
                        columns - 1,
                        Math.max(
                          0,
                          Math.round(
                            selectedOffsetMeters / moduleLengthMeters +
                            (columns - 1) / 2,
                          ),
                        ),
                      ) + 1
                      : Math.min(
                        rows - 1,
                        Math.max(
                          0,
                          Math.round(
                            selectedOffsetMeters / moduleWidthMeters +
                            (rows - 1) / 2,
                          ),
                        ),
                      ) + 1
                  }
                  onChange={(event) => {
                    const idx = Number(event.target.value) - 1;
                    const isNS =
                      selectedPlacement.side === "north" ||
                      selectedPlacement.side === "south";
                    const plateCount = isNS ? columns : rows;
                    const plateSize = isNS
                      ? moduleLengthMeters
                      : moduleWidthMeters;
                    const offsetMeters =
                      (idx - (plateCount - 1) / 2) * plateSize;
                    onPipeOffsetChange?.(
                      selectedPipe.type,
                      selectedPipe.id,
                      offsetMeters,
                    );
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#0B5CFF]"
                >
                  {Array.from({
                    length:
                      selectedPlacement.side === "north" ||
                        selectedPlacement.side === "south"
                        ? columns
                        : rows,
                  }).map((_, i) => (
                    <option key={i} value={i + 1}>
                      {selectedPlacement.side === "north" ||
                        selectedPlacement.side === "south"
                        ? "Column"
                        : "Row"}{" "}
                      {i + 1}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {selectedPlacement.side === "top" &&
              selectedPipe.type !== "manhole" && (
                <label className="mt-3 block">
                  <span className="mb-1 block text-xs font-semibold text-slate-600">
                    Top Depth Offset (m)
                  </span>
                  <input
                    type="range"
                    min={-selectedTopCrossOffsetLimit}
                    max={selectedTopCrossOffsetLimit}
                    step={0.1}
                    value={Math.max(
                      -selectedTopCrossOffsetLimit,
                      Math.min(
                        selectedTopCrossOffsetLimit,
                        selectedCrossOffsetMeters,
                      ),
                    )}
                    onChange={(event) => {
                      const rawValue = Number(event.target.value);
                      const clampedValue = Math.max(
                        -selectedTopCrossOffsetLimit,
                        Math.min(selectedTopCrossOffsetLimit, rawValue),
                      );
                      onPipeCrossOffsetChange?.(
                        selectedPipe.type,
                        selectedPipe.id,
                        clampedValue,
                      );
                    }}
                    className="w-full accent-[#0B5CFF]"
                  />
                  <div className="mt-1 text-sm font-semibold text-[#0B5CFF]">
                    {selectedCrossOffsetMeters.toFixed(1)} m
                  </div>
                </label>
              )}

            {selectedPipe.type === "manhole" && (
              <div className="flex flex-col gap-3">
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-slate-600">
                    Column (Left to Right)
                  </span>
                  <select
                    value={currentManholeCol}
                    onChange={(event) => {
                      const col = Number(event.target.value) - 1;
                      const offsetMeters =
                        (col - (columns - 1) / 2) * moduleLengthMeters;
                      onPipeOffsetChange?.(
                        selectedPipe.type,
                        selectedPipe.id,
                        offsetMeters,
                      );
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#0B5CFF]"
                  >
                    {Array.from({ length: columns }).map((_, i) => (
                      <option key={i} value={i + 1}>
                        {i + 1}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-slate-600">
                    Row (Back to Front)
                  </span>
                  <select
                    value={currentManholeRow}
                    onChange={(event) => {
                      const row = Number(event.target.value) - 1;
                      const crossOffsetMeters =
                        (row - (rows - 1) / 2) * moduleWidthMeters;
                      onPipeCrossOffsetChange?.(
                        selectedPipe.type,
                        selectedPipe.id,
                        crossOffsetMeters,
                      );
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-[#0B5CFF]"
                  >
                    {Array.from({ length: rows }).map((_, i) => (
                      <option key={i} value={i + 1}>
                        {i + 1}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            {/* Engineering derived stats panel */}
            <div className="mt-4 rounded-lg border border-slate-200 bg-[#F8FAFF] p-3">
              <div className="mb-2 text-xs font-bold text-slate-500 uppercase tracking-wide">
                Engineering Summary
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">FSL</span>
                  <span className="font-mono font-semibold text-slate-700">
                    {uiFslM.toFixed(3)} m
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Outlet Invert Level</span>
                  <span className="font-mono font-semibold text-slate-700">
                    {govOutletILM.toFixed(3)} m
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Tank RL</span>
                  <span className="font-mono font-semibold text-slate-700">
                    {uiTankRLM.toFixed(3)} m
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Manhole Height</span>
                  <span className="font-mono font-semibold text-slate-700">
                    {(uiManholeHeightMm / 1000).toFixed(3)} m
                  </span>
                </div>
                <div className="border-t border-slate-200 my-1" />
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Max Inlet IL</span>
                  <span className="font-mono font-semibold text-emerald-700">
                    {maxIILM.toFixed(3)} m
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Min Inlet IL</span>
                  <span className="font-mono font-semibold text-amber-700">
                    {minIILM.toFixed(3)} m
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Excavation Length</span>
                  <span className="font-mono font-semibold text-slate-700">
                    {(uiExcavationLengthMm / 1000).toFixed(3)} m
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="absolute bottom-4 right-4 flex flex-col gap-2 rounded-xl border border-white/60 bg-white/90 p-3 shadow-lg backdrop-blur">
        <button
          type="button"
          onClick={() => setShowDimensions((prev) => !prev)}
          className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${showDimensions ? "bg-[#0B5CFF] text-white" : "bg-[#F3F6FB] text-[#14479E]"}`}
        >
          <Ruler size={16} />
          Dimensions
        </button>
        {/* <button
          type="button"
          onClick={handleExport}
          title="Export as PNG"
          aria-label="Export as PNG"
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold bg-[#F3F6FB] text-[#14479E] transition hover:bg-[#E7EEF8]"
        >
          <Download size={16} />
          Export
        </button> */}
        <button
          type="button"
          onClick={() => void handleFullscreenToggle()}
          title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          className="flex h-10 items-center justify-center rounded-lg bg-[#F3F6FB] text-[#14479E] transition hover:bg-[#E7EEF8]"
        >
          {isFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
        </button>
      </div>
      <div className="absolute left-4 top-4 rounded-xl border border-white/60 bg-white/92 p-3 text-xs shadow-lg backdrop-blur">
        <div className="mb-2 text-sm font-semibold text-[#14479E]">
          3D Legend
        </div>
        <div className="flex items-center gap-2 text-slate-600">
          <span className="h-3.5 w-3.5 rounded bg-[#4A5565]" />
          Surface layer
        </div>
        <div className="mt-1 flex items-center gap-2 text-slate-600">
          <span className="h-3.5 w-3.5 rounded bg-[#C79A6C]" />
          Backfill zone
        </div>
        <div className="mt-1 flex items-center gap-2 text-slate-600">
          <span className="h-3.5 w-3.5 rounded bg-[#AEB7C3]" />
          EcoCube module
        </div>
      </div>
    </div>
  );
}

useGLTF.preload(MODULE_MODEL_PATH);
useGLTF.preload(MODULE_HALF_MODEL_PATH);
useGLTF.preload(MODULE_SIDE_PLATE_PATH);
useGLTF.preload(INLET_MODEL_PATH);
useGLTF.preload(MANHOLE_ROUND_MODEL_PATH);
useGLTF.preload(MANHOLE_RECTANGULAR_MODEL_PATH);
