import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Dialog,
  DialogContent,
  DialogTitle,
  FormControl,
  InputAdornment,
  IconButton,
  InputLabel,
  Grid,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
  Tabs,
  Tab,
} from "@mui/material";
import { LoadingButton } from "@mui/lab";
import {
  ChevronLeft,
  ChevronDown,
  Download,
  Info,
  Package2,
  Printer,
  Plus,
  Trash2,
  Settings2,
  X,
} from "lucide-react";
import { useNavigate, useParams } from "react-router";
import {
  PipePlacement,
  PipePlacementSide,
  useAppData,
} from "../../context/DataContext";
import { FormProvider, RHFTextField } from "../../components/hook-form";
import { StormwaterTank3D } from "../../components/StormwaterTank3D";
import {
  createEcocubeInput,
  getEcocubeInput,
  updateEcocubeInput,
} from "../../api/ecocube";
import {
  BlueprintPlacementPayload,
  updateModelBlueprint,
} from "../../api/blueprint";
import { validateMaxDecimals } from "../../utils/validation";
import { paths } from "../../routes/paths";

type EcocubeMaterials = {
  metres_wide: number | null;
  metres_long: number | null;
  cubes_wide: number | null;
  cubes_long: number | null;
  system_footprint: number | null;
  tank_storage: number | null;
  excavation_volume: number | null;
  initial_backfill_required: number | null;
  final_backfill_required: number | null;
  no_double_clips: number | null;
  no_half_cubes: number | null;
  no_full_cubes: number | null;
  no_half_side_plates: number | null;
  no_full_side_plates: number | null;
  double_clips: number | null;
  no_single_clips: number | null;
  no_non_woven_geotextile: number | null;
  liner_required: number | null;
  number_of_inlets?: number | null;
  number_of_outlets?: number | null;
  inlet?: Array<{
    id?: string;
    side?: "front" | "back" | "left" | "right" | "top" | null;
    horizontal_offset?: number | null;
    vertical_offset?: number | null;
    top_depth_offset?: number | null;
    invert_level?: number | null;
  }> | null;
  outlet?: Array<{
    id?: string;
    side?: "front" | "back" | "left" | "right" | "top" | null;
    horizontal_offset?: number | null;
    vertical_offset?: number | null;
    top_depth_offset?: number | null;
    invert_level?: number | null;
  }> | null;
  manhole?: Array<{
    id?: string;
    side?: "front" | "back" | "left" | "right" | "top" | null;
    horizontal_offset?: number | null;
    vertical_offset?: number | null;
    top_depth_offset?: number | null;
    manhole_shape?: "circular" | "rectangular" | null;
    invert_level?: number | null;
  }> | null;
  number_of_manholes?: number | null;
};

type EcocubeGeometry = {
  finished_surface_level: number | null;
  outlet_invert_level: number | null;
  minimum_cover_depth: number | null;
  cover_depth: number | null;
  stack_length: number | null;
  stack_number: string | null;
};

type ConfigDrawerFormValues = {
  finished_surface_level: number;
  base_of_tank_level: number;
  availableDepthToInvertAz: number;
  targetStorageVolume: number;
  maxLayersPossible: number;
  layersInThisSystem: number;
  constrainingFactor: "Length" | "Width";
  constrainingDimension: number;
};

function StatCard({
  label,
  value,
  helper,
}: {
  label: string;
  value: string;
  helper?: string;
}) {
  return (
    <Box
      sx={{
        p: 2,
        border: "1px solid",
        borderColor: "divider",
        borderRadius: 2,
        bgcolor: "background.default",
      }}
    >
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="subtitle1">{value}</Typography>
      {helper && (
        <Typography variant="body2" color="text.secondary">
          {helper}
        </Typography>
      )}
    </Box>
  );
}

function formatMetric(
  value: number | null | undefined,
  suffix: string,
  digits = 2,
) {
  return value == null ? "-" : `${value.toFixed(digits)} ${suffix}`;
}

const PIPE_SIDE_OPTIONS: Array<{ value: PipePlacementSide; label: string }> = [
  { value: "west", label: "Left Side" },
  { value: "east", label: "Right Side" },
  { value: "north", label: "Front Side" },
  { value: "south", label: "Back Side" },
  { value: "top", label: "Top" },
];

const INLET_OUTLET_SIDE_OPTIONS: Array<{
  value: PipePlacementSide;
  label: string;
}> = [
    { value: "west", label: "Left Side" },
    { value: "east", label: "Right Side" },
    { value: "north", label: "Front Side" },
    { value: "south", label: "Back Side" },
  ];

const PIPE_DIAMETER_OPTIONS = [
  100, 150, 225, 300, 375, 450, 525, 600, 750, 900, 1050,
];
const DEFAULT_PIPE_DIAMETER_MM = 150;
const PLACEMENT_SPACING_METERS = 1.5;
const PLACEMENT_SLOT_TOLERANCE_METERS = 0.08;

const BLUEPRINT_SIDE_MAP: Record<
  PipePlacementSide,
  BlueprintPlacementPayload["side"]
> = {
  north: "front",
  south: "back",
  east: "right",
  west: "left",
  top: "top",
};

const PIPE_SIDE_FROM_BLUEPRINT: Record<
  BlueprintPlacementPayload["side"],
  PipePlacementSide
> = {
  front: "north",
  back: "south",
  left: "west",
  right: "east",
  top: "top",
};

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

function getSideAxisLength(
  side: PipePlacementSide,
  lengthMeters: number,
  widthMeters: number,
) {
  switch (side) {
    case "west":
    case "east":
      return widthMeters;
    case "north":
    case "south":
    case "top":
    default:
      return lengthMeters;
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
  lengthMeters: number,
  widthMeters: number,
  targetCount: number,
) {
  const axisLength = getSideAxisLength(side, lengthMeters, widthMeters);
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
  return {
    id: `${prefix}-${index + 1}`,
    side,
    offsetMeters: slot.offsetMeters,
    crossOffsetMeters: slot.crossOffsetMeters,
    verticalOffsetMeters: slot.verticalOffsetMeters,
    diameterMm: DEFAULT_PIPE_DIAMETER_MM,
    invert_level: 0,
    shape: "circular" as const,
  };
}

function normalizeExistingPlacement(
  placement: PipePlacement,
  index: number,
  prefix: "inlet" | "outlet" | "manhole",
  defaultSide: PipePlacementSide,
) {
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

function buildGeneratedPlacements(
  count: number,
  prefix: "inlet" | "outlet" | "manhole",
  defaultSide: PipePlacementSide,
  lengthMeters: number,
  widthMeters: number,
) {
  const axisLength = getSideAxisLength(defaultSide, lengthMeters, widthMeters);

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
  lengthMeters: number,
  widthMeters: number,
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
      lengthMeters,
      widthMeters,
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
      lengthMeters,
      widthMeters,
      normalizedCount,
    );
    next.push(buildPlacement(prefix, next.length, defaultSide, slot));
  }

  return next;
}

function movePlacementToAvailableSlot(
  placements: PipePlacement[],
  index: number,
  side: PipePlacementSide,
  lengthMeters: number,
  widthMeters: number,
) {
  const occupied = placements.filter((_, placementIndex) => {
    return placementIndex !== index;
  });
  const slot = getAvailablePlacementSlot(
    side,
    occupied,
    lengthMeters,
    widthMeters,
    placements.length,
  );

  return placements.map((placement, placementIndex) =>
    placementIndex === index
      ? {
        ...placement,
        side,
        offsetMeters: slot.offsetMeters,
        crossOffsetMeters: slot.crossOffsetMeters,
        verticalOffsetMeters: slot.verticalOffsetMeters,
      }
      : placement,
  );
}

function normalizeOffset(value: number | null | undefined) {
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : 0;
}

function buildBlueprintPlacements(
  placements: PipePlacement[] | undefined,
  type: "inlet" | "outlet" | "manhole",
): any[] {
  return (placements || []).map((placement) => ({
    side: BLUEPRINT_SIDE_MAP[placement.side],
    type,
    horizontal_offset: normalizeOffset(placement.offsetMeters),
    vertical_offset: normalizeOffset(placement.verticalOffsetMeters),
    top_depth_offset: normalizeOffset(placement.crossOffsetMeters),
    invert_level: safeNumber(placement.invert_level),
    ...(type === "manhole"
      ? { manhole_shape: placement.shape ?? "circular" }
      : {}),
  }));
}

function buildPipePlacementsFromBlueprint(
  placements:
    | EcocubeMaterials["inlet"]
    | EcocubeMaterials["outlet"]
    | EcocubeMaterials["manhole"]
    | undefined,
  prefix: "inlet" | "outlet" | "manhole",
): PipePlacement[] {
  return (placements || []).map((placement, index) => ({
    id: placement.id || `${prefix}-${index + 1}`,
    side: PIPE_SIDE_FROM_BLUEPRINT[placement.side || "top"] || "top",
    offsetMeters: normalizeOffset(placement.horizontal_offset),
    verticalOffsetMeters: normalizeOffset(placement.vertical_offset),
    crossOffsetMeters: normalizeOffset(placement.top_depth_offset),
    diameterMm: 150,
    invert_level: normalizeOffset(placement.invert_level),
    ...(prefix === "manhole"
      ? { shape: (placement as any).manhole_shape ?? "circular" }
      : {}),
  }));
}

function safeNumber(value: unknown) {
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : 0;
}

function normalizeDiameterMm(value: number) {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return 150;
  return Math.min(2000, Math.max(0, numericValue));
}

function normalizeConstrainingFactor(value: unknown): "Length" | "Width" {
  return String(value).toLowerCase() === "width" ? "Width" : "Length";
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function unwrapEcocubePayload(payload: unknown): Record<string, unknown> {
  if (!payload || typeof payload !== "object") {
    return {};
  }

  const root = payload as Record<string, unknown>;

  if (root.data && typeof root.data === "object" && !Array.isArray(root.data)) {
    return root.data as Record<string, unknown>;
  }

  return root;
}

function getEcocubeInputSection(payload: unknown) {
  const source = unwrapEcocubePayload(payload);
  if ("input" in source) {
    return (source.input ?? {}) as Record<string, unknown>;
  }
  return source;
}

function getEcocubeMaterialSection(payload: unknown) {
  const source = unwrapEcocubePayload(payload);
  if ("material" in source) {
    return ((source.material ?? {}) as EcocubeMaterials) || null;
  }
  return (source as EcocubeMaterials) || null;
}

function getEcocubeGeometrySection(payload: unknown): EcocubeGeometry | null {
  const source = unwrapEcocubePayload(payload);
  if ("geometry" in source) {
    const geometry = (source.geometry ?? {}) as Record<string, unknown>;
    return {
      finished_surface_level:
        geometry.finished_surface_level == null
          ? null
          : safeNumber(geometry.finished_surface_level),
      outlet_invert_level:
        geometry.outlet_invert_level == null
          ? null
          : safeNumber(geometry.outlet_invert_level),
      minimum_cover_depth:
        geometry.minimum_cover_depth == null
          ? null
          : safeNumber(geometry.minimum_cover_depth),
      cover_depth:
        geometry.cover_depth == null ? null : safeNumber(geometry.cover_depth),
      stack_length:
        geometry.stack_length == null
          ? null
          : safeNumber(geometry.stack_length),
      stack_number:
        geometry.stack_number == null ? null : String(geometry.stack_number),
    };
  }
  return null;
}

export function DesignDetails3DView() {
  const navigate = useNavigate();
  const params = useParams<{ projectId: string }>();
  const { data, updateData } = useAppData();
  const projectId = params.projectId ?? data.projectId;
  const knownVolume =
    data.knowsVolume === "yes" ||
    localStorage.getItem("valueknownn") === "true";
  console.log(data, "data in 3d view");
  const [materials, setMaterials] = useState<EcocubeMaterials | null>(null);
  console.log(materials, "materials in 3d view");
  const [geometry, setGeometry] = useState<EcocubeGeometry | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [layoutOpen, setLayoutOpen] = useState(false);
  const [materialsOpen, setMaterialsOpen] = useState(false);
  const [pipeConfigOpen, setPipeConfigOpen] = useState(false);
  const [currentTab, setCurrentTab] = useState("input");
  const [expandedAccordion, setExpandedAccordion] = useState<string | null>("inlets");
  const [continueLoading, setContinueLoading] = useState(false);
  const [continueError, setContinueError] = useState<string | null>(null);
  const [configSaving, setConfigSaving] = useState(false);

  const handleAccordionChange = (panel: string) => (_event: React.SyntheticEvent, isExpanded: boolean) => {
    setExpandedAccordion(isExpanded ? panel : null);
  };
  const [configError, setConfigError] = useState<string | null>(null);
  const [configInfo, setConfigInfo] = useState<string | null>(null);
  const [ecocubeProjectCreated, setEcocubeProjectCreated] = useState<
    boolean | null
  >(null);
  const [activeILRaw, setActiveILRaw] = useState<Record<string, string>>({});
  console.log(geometry, "geometry in 3d view");

  const decimalField = (fieldName: string) =>
    yup
      .number()
      .transform((value, originalValue) =>
        originalValue === "" ? undefined : value,
      )
      .test(
        "max-decimals",
        "Only 3 digits are allowed after decimal point.",
        validateMaxDecimals,
      )
      .typeError(`${fieldName} must be a number`);

  const configSchema = yup.object({
    finished_surface_level: decimalField("Finish surface level")
      .min(0, "Finish surface level must be at least 0.00 m")
      .max(1000000, "Finish surface level must be less than 1,000,000 m")
      .required("Finish surface level is required"),

    base_of_tank_level: decimalField("Base of tank level")
      .min(0, "Base of tank level must be 0 or greater")
      .required("Base of tank level is required"),

    availableDepthToInvertAz: yup
      .number()
      .typeError("Must be a number")
      .min(0, "Depth must be 0 or greater")
      .required("Depth is required"),
    targetStorageVolume: yup
      .number()
      .typeError("Must be a number")
      .min(0, "Target volume must be 0 or greater")
      .required("Target volume is required"),
    maxLayersPossible: yup
      .number()
      .typeError("Must be a number")
      .min(0)
      .required(),
    layersInThisSystem: yup
      .number()
      .typeError("Must be a number")
      .oneOf([0.5, 1.0, 1.5, 2.0, 2.5, 3.0], "Invalid layer value")
      .test("max-layers", "Cannot exceed max layers", function (value) {
        return !value || value <= (this.parent.maxLayersPossible || 3.0);
      })
      .required("Layers are required"),
    constrainingFactor: yup
      .mixed<"Length" | "Width">()
      .oneOf(["Length", "Width"])
      .required(),
    constrainingDimension: decimalField("Constraining dimension")
      .min(0, "Constraining dimension must be 0 or greater")
      .max(1000000, "Constraining dimension must be less than 1,000,000 m")
      .required("Constraining dimension is required"),
  });

  const configMethods = useForm<ConfigDrawerFormValues>({
    resolver: yupResolver(configSchema),
    mode: "onChange",
    defaultValues: {
      finished_surface_level: 100,
      base_of_tank_level: 0,
      availableDepthToInvertAz: 0,
      targetStorageVolume: 0,
      maxLayersPossible: 0,
      layersInThisSystem: 0,
      constrainingFactor: "Length",
      constrainingDimension: 0,
    },
  });

  const {
    reset: resetConfigForm,
    watch: watchConfigValues,
    setValue: setConfigValue,
    handleSubmit: handleConfigSubmit,
  } = configMethods;
  const configValues = watchConfigValues();

  const calculateMaxLayers = (availableDepth: number) => {
    if (availableDepth < 1.4) return 0.5;
    if (availableDepth <= 2.199) return 1.0;
    if (availableDepth <= 2.999) return 2.0;
    return 3.0;
  };

  const loadConfigInputs = async () => {
    if (!projectId) {
      setConfigError("Project ID not found.");
      return;
    }

    setConfigError(null);
    setConfigInfo(null);

    try {
      const ecocubeData = await getEcocubeInput(projectId);

      const inputData = getEcocubeInputSection(ecocubeData);

      // Geometry section
      const geometryData = getEcocubeGeometrySection(ecocubeData);

      const constrainingFactor = normalizeConstrainingFactor(
        inputData?.constraining_factor ?? data.constrainingFactor ?? "Length",
      );

      const availableDepthM =
        safeNumber(inputData?.available_depth_to_invert) ||
        safeNumber(data.availableDepthToInvertAz) ||
        safeNumber(data.tankDepth);

      const computedMaxLayers = calculateMaxLayers(availableDepthM);

      const layersInSystem = Math.min(
        safeNumber(inputData?.layers_in_system ?? data.layersInThisSystem ?? 0),
        safeNumber(inputData?.max_layers_possible ?? computedMaxLayers),
      );

      setEcocubeProjectCreated(
        typeof inputData?.project_created === "boolean"
          ? (inputData.project_created as boolean)
          : null,
      );

      const finished_surface_level =
        safeNumber(inputData?.fsl_user_input) ||
        (geometryData?.finished_surface_level
          ? geometryData.finished_surface_level / 1000
          : 0) ||
        safeNumber(data.finished_surface_level) ||
        100;

      const base_of_tank_level =
        inputData?.base_of_tank_level != null
          ? safeNumber(inputData.base_of_tank_level)
          : data.base_of_tank_level
            ? safeNumber(data.base_of_tank_level)
            : Number((finished_surface_level - availableDepthM).toFixed(3));

      const targetStorageVolume = safeNumber(
        inputData?.target_storage_volume ?? data.targetStorageVolume,
      );

      const maxLayersPossible = safeNumber(
        inputData?.max_layers_possible ?? computedMaxLayers,
      );

      const constrainingDimension = safeNumber(
        inputData?.constraining_dimension ?? data.constrainingDimension,
      );

      const numberOfInlets = safeNumber(
        inputData?.number_of_inlets ?? data.numberOfInlets,
      );

      const numberOfOutlets = safeNumber(
        inputData?.number_of_outlets ?? data.numberOfOutlets,
      );

      const numberOfManholes = safeNumber(
        inputData?.number_of_manholes ?? data.numberOfManholes,
      );

      const configData = {
        availableDepthToInvertAz: availableDepthM,
        finished_surface_level,
        base_of_tank_level,
        targetStorageVolume,
        maxLayersPossible,
        layersInThisSystem: layersInSystem,
        constrainingFactor,
        constrainingDimension,
      };

      resetConfigForm(configData);
      updateData(configData);
    } catch (fetchError: any) {
      console.error("Load config drawer inputs error:", fetchError);

      setConfigError(fetchError?.message || "Unable to load current inputs.");
    }
  };

  const getDerivedVerticalOffset = (
    ilM: number,
    diameterMm: number,
    side: string,
    type: "inlet" | "outlet" | "manhole",
  ) => {
    const fslM = (geometry?.finished_surface_level || 100000) / 1000;
    const availDepthM =
      safeNumber(data.availableDepthToInvertAz) || safeNumber(data.tankDepth);
    const govOutletILM = fslM - availDepthM;

    const stacks =
      Number.isFinite(data.layersInThisSystem) && data.layersInThisSystem > 0
        ? Math.max(0.5, Math.round(data.layersInThisSystem * 2) / 2)
        : 1;
    const stackHeightMm = geometry?.stack_length ?? stacks * 780;
    const stackHeightM = stackHeightMm / 1000;

    const tankRLM = govOutletILM + stackHeightM;
    const topClearanceM = fslM - tankRLM;
    const maxIILM = fslM - topClearanceM - diameterMm / 1000;
    const minIILM = fslM - availDepthM;

    const MODULE_STACK_HEIGHT = 1.5;
    const fullLayerCount = Math.floor(stacks);
    const hasHalfLayer = stacks % 1 !== 0;
    const uiStackTopY =
      fullLayerCount * MODULE_STACK_HEIGHT +
      (hasHalfLayer ? MODULE_STACK_HEIGHT / 2 : 0);

    const uiModuleTop =
      uiStackTopY <= MODULE_STACK_HEIGHT / 2
        ? uiStackTopY
        : uiStackTopY - MODULE_STACK_HEIGHT * 0.45;
    const uiPipeCenterY = Math.min(
      uiModuleTop * 0.55,
      MODULE_STACK_HEIGHT * 0.72,
    );
    const uiSceneDiameter = (diameterMm / 1000) * (MODULE_STACK_HEIGHT / 0.78);
    const uiSceneRadius = Math.max(0.05, uiSceneDiameter / 2);

    const selectedMinV = uiSceneRadius - uiPipeCenterY;
    const selectedMaxV = uiStackTopY - uiSceneRadius - uiPipeCenterY;

    if (side === "top") {
      const pipeRadM = diameterMm / 2000;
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

  const getDerivedIL = (
    vOffset: number,
    diameterMm: number,
    side: string,
    type: "inlet" | "outlet" | "manhole",
  ) => {
    const fslM = (geometry?.finished_surface_level || 100000) / 1000;
    const availDepthM =
      safeNumber(data.availableDepthToInvertAz) || safeNumber(data.tankDepth);
    const govOutletILM = fslM - availDepthM;

    const stacks =
      Number.isFinite(data.layersInThisSystem) && data.layersInThisSystem > 0
        ? Math.max(0.5, Math.round(data.layersInThisSystem * 2) / 2)
        : 1;
    const stackHeightMm = geometry?.stack_length ?? stacks * 780;

    const tankRLM = govOutletILM + stackHeightMm / 1000;
    const topClearanceM = fslM - tankRLM;
    const maxIILM = fslM - topClearanceM - diameterMm / 1000;
    const minIILM = fslM - availDepthM;

    const MODULE_STACK_HEIGHT = 1.5;
    const fullLayerCount = Math.floor(stacks);
    const hasHalfLayer = stacks % 1 !== 0;
    const uiStackTopY =
      fullLayerCount * MODULE_STACK_HEIGHT +
      (hasHalfLayer ? MODULE_STACK_HEIGHT / 2 : 0);

    const uiModuleTop =
      uiStackTopY <= MODULE_STACK_HEIGHT / 2
        ? uiStackTopY
        : uiStackTopY - MODULE_STACK_HEIGHT * 0.45;
    const uiPipeCenterY = Math.min(
      uiModuleTop * 0.55,
      MODULE_STACK_HEIGHT * 0.72,
    );
    const uiSceneDiameter = (diameterMm / 1000) * (MODULE_STACK_HEIGHT / 0.78);
    const uiSceneRadius = Math.max(0.05, uiSceneDiameter / 2);

    const selectedMinV = uiSceneRadius - uiPipeCenterY;
    const selectedMaxV = uiStackTopY - uiSceneRadius - uiPipeCenterY;

    let vOffsetRaw = vOffset;
    if (type === "outlet" && side !== "top") {
      vOffsetRaw = selectedMinV;
    } else if (type === "inlet") {
      if (vOffsetRaw >= 999 || (vOffsetRaw === 0 && side !== "top")) {
        vOffsetRaw = selectedMaxV;
      } else if (vOffsetRaw <= -999) {
        vOffsetRaw = selectedMinV;
      }
    }

    if (side === "top") {
      const pipeRadM = diameterMm / 2000;
      const pipeSceneY = uiModuleTop + 0.2 + vOffsetRaw;
      return Number((govOutletILM + pipeSceneY - pipeRadM).toFixed(3));
    }

    const t = (vOffsetRaw - selectedMinV) / (selectedMaxV - selectedMinV || 1);
    const interpolatedIL = minIILM + t * (maxIILM - minIILM);
    return Number(interpolatedIL.toFixed(3));
  };

  const getPipeILValidation = (
    type: "inlet" | "outlet",
    diameterMm: number,
    ilVal: number | string,
    side: string,
  ) => {
    if (side === "top")
      return { valid: true, message: null, minBound: null, maxBound: null };

    const ilStr = String(ilVal);
    try {
      yup
        .number()
        .transform((value, originalValue) =>
          originalValue === "" ? undefined : value,
        )
        .test(
          "max-decimals",
          "Only 3 digits are allowed after decimal point.",
          validateMaxDecimals,
        )
        .typeError("Must be a number")
        .validateSync(ilStr);
    } catch (err: any) {
      return {
        valid: false,
        message: err.message,
        minBound: null,
        maxBound: null,
      };
    }

    const ilM = Number(ilStr);
    if (Number.isNaN(ilM) || ilStr.trim() === "") {
      return {
        valid: false,
        message: "Must be a number",
        minBound: null,
        maxBound: null,
      };
    }

    const fslM = (geometry?.finished_surface_level || 100000) / 1000;
    const availDepthM =
      safeNumber(data.availableDepthToInvertAz) || safeNumber(data.tankDepth);
    const govOutletILM = fslM - availDepthM;

    const stacks =
      Number.isFinite(data.layersInThisSystem) && data.layersInThisSystem > 0
        ? Math.max(0.5, Math.round(data.layersInThisSystem * 2) / 2)
        : 1;
    const stackHeightMm = geometry?.stack_length ?? stacks * 780;
    const stackHeightM = stackHeightMm / 1000;

    const tankRLM = govOutletILM + stackHeightM;
    const topClearanceM = fslM - tankRLM;
    const maxIILM = fslM - topClearanceM - diameterMm / 1000;
    const minIILM = fslM - availDepthM;

    const IL_EPSILON = 0.0005;

    let tooLow = false;
    let tooHigh = false;
    let minBound = minIILM;
    let maxBound = maxIILM;

    if (type === "inlet") {
      tooLow = ilM < minIILM - IL_EPSILON;
      tooHigh = ilM > maxIILM + IL_EPSILON;
    } else {
      tooLow = ilM < govOutletILM - IL_EPSILON;
      tooHigh = ilM > maxIILM + IL_EPSILON;
      minBound = govOutletILM;
    }

    if (tooLow) {
      return {
        valid: false,
        message: `Must be ≥ ${minBound.toFixed(3)} m (Min IL)`,
        minBound,
        maxBound,
      };
    }
    if (tooHigh) {
      return {
        valid: false,
        message: `Must be ≤ ${maxBound.toFixed(3)} m (Max IL)`,
        minBound,
        maxBound,
      };
    }

    return { valid: true, message: null, minBound, maxBound };
  };

  const modelLengthMeters =
    (materials?.metres_long ?? 6 * 1.35) > 0
      ? Number(materials?.metres_long ?? 6 * 1.35)
      : 6 * 1.35;
  const modelWidthMeters =
    (materials?.metres_wide ?? 4 * 0.675) > 0
      ? Number(materials?.metres_wide ?? 4 * 0.675)
      : 4 * 0.675;

  useEffect(() => {
    const nextInletPlacements = syncPlacements(
      data.inletPlacements || [],
      Number(data.numberOfInlets ?? 0),
      "inlet",
      "west",
      modelLengthMeters,
      modelWidthMeters,
    );
    const nextOutletPlacements = syncPlacements(
      data.outletPlacements || [],
      Number(data.numberOfOutlets ?? 0),
      "outlet",
      "east",
      modelLengthMeters,
      modelWidthMeters,
    );
    const nextManholePlacements = syncPlacements(
      data.manholePlacements || [],
      Number(data.numberOfManholes ?? 0),
      "manhole",
      "top",
      modelLengthMeters,
      modelWidthMeters,
    );

    const inletChanged =
      nextInletPlacements.length !== (data.inletPlacements?.length || 0) ||
      nextInletPlacements.some(
        (item, index) =>
          item.id !== data.inletPlacements?.[index]?.id ||
          item.side !== data.inletPlacements?.[index]?.side,
      );
    const outletChanged =
      nextOutletPlacements.length !== (data.outletPlacements?.length || 0) ||
      nextOutletPlacements.some(
        (item, index) =>
          item.id !== data.outletPlacements?.[index]?.id ||
          item.side !== data.outletPlacements?.[index]?.side,
      );
    const manholeChanged =
      nextManholePlacements.length !== (data.manholePlacements?.length || 0) ||
      nextManholePlacements.some(
        (item, index) =>
          item.id !== data.manholePlacements?.[index]?.id ||
          item.side !== data.manholePlacements?.[index]?.side,
      );
    const inletOffsetChanged = nextInletPlacements.some(
      (item, index) =>
        item.offsetMeters !==
        (data.inletPlacements?.[index]?.offsetMeters ?? 0) ||
        item.crossOffsetMeters !==
        (data.inletPlacements?.[index]?.crossOffsetMeters ?? 0) ||
        item.verticalOffsetMeters !==
        (data.inletPlacements?.[index]?.verticalOffsetMeters ?? 0) ||
        item.diameterMm !== (data.inletPlacements?.[index]?.diameterMm ?? 150),
    );
    const outletOffsetChanged = nextOutletPlacements.some(
      (item, index) =>
        item.offsetMeters !==
        (data.outletPlacements?.[index]?.offsetMeters ?? 0) ||
        item.crossOffsetMeters !==
        (data.outletPlacements?.[index]?.crossOffsetMeters ?? 0) ||
        item.verticalOffsetMeters !==
        (data.outletPlacements?.[index]?.verticalOffsetMeters ?? 0) ||
        item.diameterMm !== (data.outletPlacements?.[index]?.diameterMm ?? 150),
    );
    const manholeOffsetChanged = nextManholePlacements.some(
      (item, index) =>
        item.offsetMeters !==
        (data.manholePlacements?.[index]?.offsetMeters ?? 0) ||
        item.crossOffsetMeters !==
        (data.manholePlacements?.[index]?.crossOffsetMeters ?? 0) ||
        item.verticalOffsetMeters !==
        (data.manholePlacements?.[index]?.verticalOffsetMeters ?? 0) ||
        item.diameterMm !==
        (data.manholePlacements?.[index]?.diameterMm ?? 150),
    );

    if (
      inletChanged ||
      outletChanged ||
      manholeChanged ||
      inletOffsetChanged ||
      outletOffsetChanged ||
      manholeOffsetChanged
    ) {
      updateData({
        inletPlacements: nextInletPlacements,
        outletPlacements: nextOutletPlacements,
        manholePlacements: nextManholePlacements,
      });
    }
  }, [
    data.inletPlacements,
    data.manholePlacements,
    data.numberOfInlets,
    data.numberOfManholes,
    data.numberOfOutlets,
    data.outletPlacements,
    materials?.metres_long,
    materials?.metres_wide,
    updateData,
  ]); const handlePipeSideChange = (
    type: "inlet" | "outlet" | "manhole",
    index: number,
    side: PipePlacementSide,
  ) => {
    const source =
      type === "inlet"
        ? data.inletPlacements
        : type === "outlet"
          ? data.outletPlacements
          : data.manholePlacements;
    const placementId = source?.[index]?.id;
    if (placementId) {
      setActiveILRaw((prev) => {
        const next = { ...prev };
        delete next[placementId];
        return next;
      });
    }
    const next = movePlacementToAvailableSlot(
      source || [],
      index,
      type === "manhole" ? "top" : side,
      modelLengthMeters,
      modelWidthMeters,
    );

    updateData(
      type === "inlet"
        ? { inletPlacements: next }
        : type === "outlet"
          ? { outletPlacements: next }
          : { manholePlacements: next },
    );
  };

  const handlePipeShapeChange = (
    type: "inlet" | "outlet" | "manhole",
    id: string,
    shape: "circular" | "rectangular",
  ) => {
    const source =
      type === "inlet"
        ? data.inletPlacements
        : type === "outlet"
          ? data.outletPlacements
          : data.manholePlacements;
    const next = source.map((item) =>
      item.id === id ? { ...item, shape } : item,
    );

    updateData(
      type === "inlet"
        ? { inletPlacements: next }
        : type === "outlet"
          ? { outletPlacements: next }
          : { manholePlacements: next },
    );
  };

  const handlePipeOffsetChange = (
    type: "inlet" | "outlet" | "manhole",
    id: string,
    offsetMeters: number,
  ) => {
    setActiveILRaw((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    const source =
      type === "inlet"
        ? data.inletPlacements
        : type === "outlet"
          ? data.outletPlacements
          : data.manholePlacements;
    const next = source.map((item) =>
      item.id === id ? { ...item, offsetMeters } : item,
    );

    updateData(
      type === "inlet"
        ? { inletPlacements: next }
        : type === "outlet"
          ? { outletPlacements: next }
          : { manholePlacements: next },
    );
  };

  const handlePipeCrossOffsetChange = (
    type: "inlet" | "outlet" | "manhole",
    id: string,
    crossOffsetMeters: number,
  ) => {
    setActiveILRaw((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    const source =
      type === "inlet"
        ? data.inletPlacements
        : type === "outlet"
          ? data.outletPlacements
          : data.manholePlacements;
    const next = source.map((item) =>
      item.id === id ? { ...item, crossOffsetMeters } : item,
    );

    updateData(
      type === "inlet"
        ? { inletPlacements: next }
        : type === "outlet"
          ? { outletPlacements: next }
          : { manholePlacements: next },
    );
  };

  const handlePipeVerticalOffsetChange = (
    type: "inlet" | "outlet" | "manhole",
    id: string,
    verticalOffsetMeters: number,
  ) => {
    setActiveILRaw((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    const source =
      type === "inlet"
        ? data.inletPlacements
        : type === "outlet"
          ? data.outletPlacements
          : data.manholePlacements;
    const next = source.map((item) =>
      item.id === id ? { ...item, verticalOffsetMeters } : item,
    );

    updateData(
      type === "inlet"
        ? { inletPlacements: next }
        : type === "outlet"
          ? { outletPlacements: next }
          : { manholePlacements: next },
    );
  };

  const handlePipeDiameterChange = (
    type: "inlet" | "outlet" | "manhole",
    id: string,
    diameterMm: number,
  ) => {
    setActiveILRaw((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    const source =
      type === "inlet"
        ? data.inletPlacements
        : type === "outlet"
          ? data.outletPlacements
          : data.manholePlacements;
    const next = source.map((item) =>
      item.id === id
        ? { ...item, diameterMm: normalizeDiameterMm(diameterMm) }
        : item,
    );

    updateData(
      type === "inlet"
        ? { inletPlacements: next }
        : type === "outlet"
          ? { outletPlacements: next }
          : { manholePlacements: next },
    );
  };

  const handlePipeInvertLevelChange = (
    type: "inlet" | "outlet" | "manhole",
    id: string,
    invert_level: number,
  ) => {
    const source =
      type === "inlet"
        ? data.inletPlacements
        : type === "outlet"
          ? data.outletPlacements
          : data.manholePlacements;
    const next = source.map((item) => {
      if (item.id === id) {
        const derivedVOffset = getDerivedVerticalOffset(
          invert_level,
          item.diameterMm ?? 150,
          item.side,
          type,
        );
        return { ...item, invert_level, verticalOffsetMeters: derivedVOffset };
      }
      return item;
    });

    updateData(
      type === "inlet"
        ? { inletPlacements: next }
        : type === "outlet"
          ? { outletPlacements: next }
          : { manholePlacements: next },
    );
  };

  const handlePipeSideUpdate = (
    type: "inlet" | "outlet" | "manhole",
    id: string,
    side: PipePlacementSide,
  ) => {
    setActiveILRaw((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    const source =
      type === "inlet"
        ? data.inletPlacements
        : type === "outlet"
          ? data.outletPlacements
          : data.manholePlacements;
    const next = movePlacementToAvailableSlot(
      source || [],
      (source || []).findIndex((item) => item.id === id),
      type === "manhole" ? "top" : side,
      modelLengthMeters,
      modelWidthMeters,
    );

    updateData(
      type === "inlet"
        ? { inletPlacements: next }
        : type === "outlet"
          ? { outletPlacements: next }
          : { manholePlacements: next },
    );
  };

  useEffect(() => {
    const fetchMaterials = async () => {
      if (!projectId) {
        setError("Project ID not found.");
        setLoading(false);
        return;
      }

      try {
        const json = await getEcocubeInput(projectId);
        const inputData = getEcocubeInputSection(json);
        const materialData = getEcocubeMaterialSection(json);
        const geometryData = getEcocubeGeometrySection(json);
        setMaterials(materialData);
        // setGeometry(geometryData);
        setGeometry({
          finished_surface_level:
            safeNumber(inputData?.fsl_user_input) * 1000 ||
            geometryData?.finished_surface_level ||
            100000,

          outlet_invert_level: geometryData?.outlet_invert_level ?? null,

          minimum_cover_depth: geometryData?.minimum_cover_depth ?? null,

          cover_depth: geometryData?.cover_depth ?? null,

          stack_length: geometryData?.stack_length ?? null,

          stack_number: geometryData?.stack_number ?? null,
        });
        updateData({
          numberOfInlets: safeNumber(
            inputData?.number_of_inlets ??
            materialData?.number_of_inlets ??
            data.numberOfInlets,
          ),
          numberOfOutlets: safeNumber(
            inputData?.number_of_outlets ??
            materialData?.number_of_outlets ??
            data.numberOfOutlets,
          ),
          numberOfManholes: safeNumber(
            inputData?.number_of_manholes ??
            materialData?.number_of_manholes ??
            data.numberOfManholes,
          ),
          inletPlacements:
            materialData?.inlet != null
              ? buildPipePlacementsFromBlueprint(materialData.inlet, "inlet")
              : data.inletPlacements,
          outletPlacements:
            materialData?.outlet != null
              ? buildPipePlacementsFromBlueprint(materialData.outlet, "outlet")
              : data.outletPlacements,
          manholePlacements:
            materialData?.manhole != null
              ? buildPipePlacementsFromBlueprint(
                materialData.manhole,
                "manhole",
              )
              : data.manholePlacements,
        });
      } catch (fetchError: any) {
        console.error("Fetch 3D design data error:", fetchError);
        setError(null);
      } finally {
        setLoading(false);
      }
    };

    fetchMaterials();
  }, [projectId, updateData]);

  useEffect(() => {
    void loadConfigInputs();
  }, [projectId]);

  const model = useMemo(() => {
    const moduleLength = 1350;
    const moduleWidth = 675;
    const moduleHeight = 780;
    const layersInThisSystem =
      Number.isFinite(data.layersInThisSystem) && data.layersInThisSystem > 0
        ? Math.max(0.5, Math.round(data.layersInThisSystem * 2) / 2)
        : 1;

    return {
      rows: materials?.cubes_wide ?? 4,
      columns: materials?.cubes_long ?? 6,
      stacks: layersInThisSystem,
      length:
        materials?.metres_long != null
          ? materials.metres_long * 1000
          : 6 * moduleLength,
      width:
        materials?.metres_wide != null
          ? materials.metres_wide * 1000
          : 4 * moduleWidth,
      height: layersInThisSystem * moduleHeight,
      backfillDepth: 300,
    };
  }, [data.layersInThisSystem, materials]);

  const availablePipeDiameters =
    model.stacks <= 1
      ? PIPE_DIAMETER_OPTIONS.filter((diameter) => diameter <= 750)
      : PIPE_DIAMETER_OPTIONS;

  const handleExport = () => {
    const dataStr = JSON.stringify({ projectId, materials }, null, 2);
    const link = document.createElement("a");
    link.href = `data:application/json;charset=utf-8,${encodeURIComponent(dataStr)}`;
    link.download = `atlan-design-${projectId || "project"}.json`;
    link.click();
  };

  const handleContinueToValidation = async () => {
    if (!projectId) {
      setContinueError("Project ID not found.");
      return;
    }

    setContinueLoading(true);
    setContinueError(null);

    const invalidInlet = (data.inletPlacements || []).some((placement) => {
      const currentILStr =
        activeILRaw[placement.id] !== undefined
          ? activeILRaw[placement.id]
          : getDerivedIL(
            placement.verticalOffsetMeters ?? 0,
            placement.diameterMm ?? 150,
            placement.side,
            "inlet",
          ).toFixed(3);
      const validation = getPipeILValidation(
        "inlet",
        placement.diameterMm ?? 150,
        currentILStr,
        placement.side,
      );
      return !validation.valid;
    });

    const invalidOutlet = (data.outletPlacements || []).some((placement) => {
      const currentILStr = getDerivedIL(
        placement.verticalOffsetMeters ?? 0,
        placement.diameterMm ?? 150,
        placement.side,
        "outlet",
      ).toFixed(3);
      const validation = getPipeILValidation(
        "outlet",
        placement.diameterMm ?? 150,
        currentILStr,
        placement.side,
      );
      return !validation.valid;
    });

    if (invalidInlet || invalidOutlet) {
      setContinueError("Please resolve all pipe level validation errors before continuing.");
      setContinueLoading(false);
      return;
    }

    try {
      const payload = {
        data: [
          ...buildBlueprintPlacements(data.inletPlacements, "inlet"),
          ...buildBlueprintPlacements(data.outletPlacements, "outlet"),
          ...buildBlueprintPlacements(data.manholePlacements, "manhole"),
        ],
      };

      await updateModelBlueprint(projectId, payload);
      navigate(paths.engineering.validation(projectId));
    } catch (saveError: any) {
      console.error("Save blueprint placements error:", saveError);
      setContinueError(
        saveError?.message ||
        "Unable to save pipe placements. Please try again.",
      );
    } finally {
      setContinueLoading(false);
    }
  };

  const runUpdateVisualization = async (
    formValues: ConfigDrawerFormValues,
    placementOverrides?: {
      inletPlacements?: PipePlacement[];
      outletPlacements?: PipePlacement[];
      manholePlacements?: PipePlacement[];
    },
  ) => {
    if (!projectId) {
      setConfigError("Project ID not found.");
      return;
    }

    setConfigSaving(true);
    setConfigError(null);
    setConfigInfo(null);
    const payload = {
      available_depth_to_invert: safeNumber(
        formValues.availableDepthToInvertAz,
      ),
      fsl_user_input: safeNumber(formValues.finished_surface_level),
      base_of_tank_level: safeNumber(formValues.base_of_tank_level),
      max_layers_possible: safeNumber(formValues.maxLayersPossible),
      layers_in_system: safeNumber(formValues.layersInThisSystem),
      include_liner: data.includeLiner ? "yes" : "no",
      target_storage_volume: safeNumber(formValues.targetStorageVolume),
      constraining_factor: formValues.constrainingFactor.toLowerCase(),
      constraining_dimension: safeNumber(formValues.constrainingDimension),
      number_of_outlets: placementOverrides?.outletPlacements
        ? placementOverrides.outletPlacements.length
        : safeNumber(data.numberOfOutlets),
      number_of_inlets: placementOverrides?.inletPlacements
        ? placementOverrides.inletPlacements.length
        : safeNumber(data.numberOfInlets),
      number_of_manholes: placementOverrides?.manholePlacements
        ? placementOverrides.manholePlacements.length
        : safeNumber(data.numberOfManholes),
    };

    try {
      let updateResponse: any = null;
      if (ecocubeProjectCreated === false) {
        updateResponse = await createEcocubeInput(projectId, payload);
      } else {
        updateResponse = await updateEcocubeInput(projectId, payload);
      }

      updateData({
        availableDepthToInvertAz: payload.available_depth_to_invert,
        finished_surface_level: payload.fsl_user_input,
        base_of_tank_level: payload.base_of_tank_level,
        maxLayersPossible: payload.max_layers_possible,
        layersInThisSystem: payload.layers_in_system,
        targetStorageVolume: updateResponse.target_storage_volume,
        constrainingFactor: formValues.constrainingFactor,
        constrainingDimension: payload.constraining_dimension,
        tankDepth: payload.available_depth_to_invert,
      });

      const updateInputData = getEcocubeInputSection(updateResponse);
      const refreshedMaterials = getEcocubeMaterialSection(updateResponse);
      const refreshedGeometry = getEcocubeGeometrySection(updateResponse);
      setMaterials(refreshedMaterials);
      setGeometry({
        finished_surface_level:
          safeNumber(updateInputData?.fsl_user_input) * 1000 ||
          refreshedGeometry?.finished_surface_level ||
          100000,

        outlet_invert_level: refreshedGeometry?.outlet_invert_level ?? null,

        minimum_cover_depth: refreshedGeometry?.minimum_cover_depth ?? null,

        cover_depth: refreshedGeometry?.cover_depth ?? null,

        stack_length: refreshedGeometry?.stack_length ?? null,

        stack_number: refreshedGeometry?.stack_number ?? null,
      });
      const nextNumberOfInlets = safeNumber(
        updateInputData?.number_of_inlets ??
        refreshedMaterials?.number_of_inlets ??
        payload.number_of_inlets,
      );
      const nextNumberOfOutlets = safeNumber(
        updateInputData?.number_of_outlets ??
        refreshedMaterials?.number_of_outlets ??
        payload.number_of_outlets,
      );
      const nextNumberOfManholes = safeNumber(
        updateInputData?.number_of_manholes ??
        refreshedMaterials?.number_of_manholes ??
        payload.number_of_manholes,
      );
      const nextLengthMeters =
        (refreshedMaterials?.metres_long ?? modelLengthMeters) > 0
          ? Number(refreshedMaterials?.metres_long ?? modelLengthMeters)
          : modelLengthMeters;
      const nextWidthMeters =
        (refreshedMaterials?.metres_wide ?? modelWidthMeters) > 0
          ? Number(refreshedMaterials?.metres_wide ?? modelWidthMeters)
          : modelWidthMeters;

      updateData({
        numberOfInlets: nextNumberOfInlets,
        numberOfOutlets: nextNumberOfOutlets,
        numberOfManholes: nextNumberOfManholes,
        inletPlacements:
          placementOverrides?.inletPlacements ??
          syncPlacements(
            data.inletPlacements || [],
            nextNumberOfInlets,
            "inlet",
            "west",
            nextLengthMeters,
            nextWidthMeters,
          ),
        outletPlacements:
          placementOverrides?.outletPlacements ??
          syncPlacements(
            data.outletPlacements || [],
            nextNumberOfOutlets,
            "outlet",
            "east",
            nextLengthMeters,
            nextWidthMeters,
          ),
        manholePlacements:
          placementOverrides?.manholePlacements ??
          syncPlacements(
            data.manholePlacements || [],
            nextNumberOfManholes,
            "manhole",
            "top",
            nextLengthMeters,
            nextWidthMeters,
          ),
      });
      setConfigValue(
        "targetStorageVolume",
        Number(updateInputData.target_storage_volume),
        { shouldValidate: true },
      );
      // setConfigInfo("Visualization updated successfully.");
      setCurrentTab("pipes");
    } catch (saveError: any) {
      console.error("Update visualization from drawer error:", saveError);
      setConfigError(
        saveError?.details ||
        saveError?.error?.message ||
        saveError?.message ||
        "Unable to update visualization.",
      );
    } finally {
      setConfigSaving(false);
    }
  };

  const handleUpdateVisualization = handleConfigSubmit((formValues) =>
    runUpdateVisualization(formValues),
  );

  useEffect(() => {
    const fsl = safeNumber(configValues.finished_surface_level);
    const btl = safeNumber(configValues.base_of_tank_level);
    const newAd = Number((fsl - btl).toFixed(3));

    if (safeNumber(configValues.availableDepthToInvertAz) !== newAd) {
      setConfigValue("availableDepthToInvertAz", newAd, {
        shouldValidate: true,
      });
      updateData({ tankDepth: newAd });
    }
  }, [
    configValues.finished_surface_level,
    configValues.base_of_tank_level,
    configValues.availableDepthToInvertAz,
    setConfigValue,
    updateData,
  ]);

  useEffect(() => {
    const layers = calculateMaxLayers(
      safeNumber(configValues.availableDepthToInvertAz),
    );
    if (safeNumber(configValues.maxLayersPossible) !== layers) {
      setConfigValue("maxLayersPossible", layers, { shouldValidate: true });
      setConfigValue("layersInThisSystem", layers, { shouldValidate: true });
    }
    if (safeNumber(configValues.layersInThisSystem) > layers) {
      setConfigValue("layersInThisSystem", layers, { shouldValidate: true });
    }
  }, [
    configValues.availableDepthToInvertAz,
    configValues.layersInThisSystem,
    configValues.maxLayersPossible,
    setConfigValue,
  ]);

  const handleAddPipe = async (type: "inlet" | "outlet" | "manhole") => {
    const countKey = `numberOf${capitalize(type)}s` as keyof typeof data;
    const placementsKey = `${type}Placements` as keyof typeof data;
    const defaultSide =
      type === "inlet" ? "west" : type === "outlet" ? "east" : "top";

    const currentPlacements = (data[placementsKey] as PipePlacement[]) || [];
    if (currentPlacements.length >= 5) {
      return;
    }
    const newCount = currentPlacements.length + 1;

    const newPlacements = syncPlacements(
      currentPlacements,
      newCount,
      type,
      defaultSide,
      modelLengthMeters,
      modelWidthMeters,
    );

    updateData({
      [countKey]: newCount,
      [placementsKey]: newPlacements,
    } as Partial<AppData>);

    setExpandedAccordion(`${type}s`);

    const currentFormValues = configMethods.getValues();
    await runUpdateVisualization(currentFormValues, {
      [placementsKey]: newPlacements,
    });
  };

  const handleDeletePipe = async (
    type: "inlet" | "outlet" | "manhole",
    idToDelete: string,
  ) => {
    const countKey = `numberOf${capitalize(type)}s` as keyof typeof data;
    const placementsKey = `${type}Placements` as keyof typeof data;

    const currentPlacements = (data[placementsKey] as PipePlacement[]) || [];
    if (currentPlacements.length === 0) return;

    const newPlacements = currentPlacements.filter((p) => p.id !== idToDelete);
    const newCount = newPlacements.length;

    updateData({
      [countKey]: newCount,
      [placementsKey]: newPlacements,
    } as Partial<AppData>);

    const currentFormValues = configMethods.getValues();
    await runUpdateVisualization(currentFormValues, {
      [placementsKey]: newPlacements,
    });
  };

  const actionButtons = (
    <Stack
      direction="row"
      spacing={1}
      sx={{
        position: "absolute",
        top: 16,
        right: 16,
        zIndex: 20,
      }}
    >
      <Button
        variant="contained"
        startIcon={<Info size={16} />}
        onClick={() => setLayoutOpen(true)}
      >
        Layout Info
      </Button>
      <Button
        variant="contained"
        color="inherit"
        startIcon={<Package2 size={16} />}
        onClick={() => setMaterialsOpen(true)}
        sx={{
          bgcolor: "background.paper",
          "&:hover": { bgcolor: "background.default" },
        }}
      >
        Materials
      </Button>
      <Button
        variant="contained"
        color="inherit"
        startIcon={<Settings2 size={16} />}
        onClick={() => setPipeConfigOpen(true)}
        sx={{
          bgcolor: "background.paper",
          "&:hover": { bgcolor: "background.default" },
        }}
      >
        Pipes
      </Button>
    </Stack>
  );

  return (
    <Box sx={{ minHeight: "100%" }}>
      <Stack spacing={2}>
        {/* ── Page heading + Back / Continue ── */}
        <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ xs: 'flex-start', sm: 'center' }} justifyContent="space-between" gap={1}>
          <Box>
            <Typography variant="h5" fontWeight={700} mb={0.5} fontSize={{ xs: '1.1rem', sm: '1.5rem' }}>3D Layout</Typography>
            <Typography variant="body2" color="text.secondary">
              Review the assembled layout and the material takeoff returned for the current AtlanCube configuration.
            </Typography>
          </Box>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ flexShrink: 0 }}>
            <Button
              variant="outlined"
              color="inherit"
              startIcon={<ChevronLeft size={18} />}
              onClick={() =>
                navigate(
                  data.moduleType === "MegaVault"
                    ? paths.engineering.tankDesign(projectId!)
                    : knownVolume
                      ? paths.dashboard.management.projects.list
                      : paths.engineering.tankInputs(projectId!),
                )
              }
            >
              Back
            </Button>
            <Button
              variant="contained"
              color="primary"
              disabled={continueLoading || !projectId}
              onClick={handleContinueToValidation}
            >
              {continueLoading ? "Saving..." : "Continue"}
            </Button>
          </Stack>
        </Stack>

        {error && <Alert severity="error">{error}</Alert>}

        <Grid container spacing={3}>
          <Grid size={{ xs: 12, lg: 4 }}>
            <Card sx={{ borderRadius: 3 }}>
              <CardContent sx={{ p: { xs: 1.5, sm: 2 } }}>
                      <Box sx={{ borderBottom: 1, borderColor: "divider", mb: 0.5 }}>
                        <Tabs
                          value={currentTab}
                          onChange={(e, newValue) => setCurrentTab(newValue)}
                        >
                          <Tab label="Edit Input" value="input" />
                          <Tab label="Pipe Config" value="pipes" />
                        </Tabs>
                      </Box>

                      {currentTab === "input" && (
                        <Stack spacing={1.5} sx={{ pt: 2 }}>
                          <Typography variant="subtitle1" fontWeight={700}>
                            Edit Inputs
                          </Typography>
                          {configError && (
                            <Alert severity="error">{configError}</Alert>
                          )}
                          {configInfo && (
                            <Alert severity="success">{configInfo}</Alert>
                          )}
                          <FormProvider
                            methods={configMethods}
                            onSubmit={handleUpdateVisualization}
                          >
                            <Stack spacing={2}>
                              <RHFTextField
                                name="finished_surface_level"
                                label="Finish Surface Level (m)"
                                type="number"
                                onWheel={(e) => e.target.blur()}
                                onChange={(e) => {
                                  if (Number(e.target.value) > 1000000) {
                                    e.preventDefault();
                                  }
                                }}
                                inputProps={{
                                  step: 0.001,
                                  inputMode: "decimal",
                                  pattern: "[0-9]*[.]?[0-9]{0,3}",
                                }}
                                InputProps={{
                                  endAdornment: (
                                    <InputAdornment position="end">
                                      m
                                    </InputAdornment>
                                  ),
                                }}
                              />
                              <RHFTextField
                                name="base_of_tank_level"
                                label="Base of Tank Level (IL) (m)"
                                type="number"
                                onWheel={(e) => e.target.blur()}
                                inputProps={{
                                  step: 0.001,
                                  inputMode: "decimal",
                                  pattern: "[0-9]*[.]?[0-9]{0,3}",
                                }}
                                InputProps={{
                                  endAdornment: (
                                    <InputAdornment position="end">
                                      m
                                    </InputAdornment>
                                  ),
                                }}
                              />
                              <RHFTextField
                                name="availableDepthToInvertAz"
                                label="Available Depth to Invert (m)"
                                type="number"
                                disabled
                                InputProps={{
                                  endAdornment: (
                                    <InputAdornment position="end">
                                      m
                                    </InputAdornment>
                                  ),
                                }}
                              />
                              <RHFTextField
                                name="targetStorageVolume"
                                label="Target Storage Volume (m3)"
                                type="number"
                                InputProps={{
                                  endAdornment: (
                                    <InputAdornment position="end">
                                      m3
                                    </InputAdornment>
                                  ),
                                  readOnly: true,
                                }}
                              />
                              <Stack direction="row" spacing={2}>
                                <RHFTextField
                                  name="maxLayersPossible"
                                  label="Max Layers Possible"
                                  type="number"
                                  InputProps={{ readOnly: true }}
                                />
                                <RHFTextField
                                  name="layersInThisSystem"
                                  select
                                  label="Layers in System"
                                >
                                  {[0.5, 1.0, 1.5, 2.0, 2.5, 3.0]
                                    .filter(
                                      (value) =>
                                        value <=
                                        (configValues.maxLayersPossible || 3.0),
                                    )
                                    .map((value) => (
                                      <MenuItem key={value} value={value}>
                                        {value.toFixed(1)}
                                      </MenuItem>
                                    ))}
                                </RHFTextField>
                              </Stack>
                              <RHFTextField
                                name="constrainingFactor"
                                select
                                label="Constraining Factor"
                              >
                                <MenuItem value="Length">Length</MenuItem>
                                <MenuItem value="Width">Width</MenuItem>
                              </RHFTextField>
                              <RHFTextField
                                name="constrainingDimension"
                                label="Constraining Dimension (m)"
                                type="number"
                                inputProps={{
                                  step: 0.001,
                                  inputMode: "decimal",
                                  pattern: "[0-9]*[.]?[0-9]{0,3}",
                                }}
                                InputProps={{
                                  endAdornment: (
                                    <InputAdornment position="end">
                                      m
                                    </InputAdornment>
                                  ),
                                }}
                              />

                              <LoadingButton
                                fullWidth
                                type="submit"
                                variant="contained"
                                size="large"
                                loading={configSaving}
                              >
                                Proceed to pipe Configuration
                              </LoadingButton>
                            </Stack>
                          </FormProvider>
                        </Stack>
                      )}

                      {currentTab === "pipes" && (
                        <Stack spacing={2} sx={{ pt: 2 }}>
                          <Accordion
                            variant="outlined"
                            expanded={expandedAccordion === "inlets"}
                            onChange={handleAccordionChange("inlets")}
                            disableGutters
                            sx={{
                              border: "none",
                              bgcolor: "transparent",
                              "&:before": { display: "none" },
                            }}
                          >
                            <AccordionSummary
                              expandIcon={<ChevronDown size={18} />}
                              sx={{ px: 0 }}
                            >
                              <Typography variant="subtitle2">
                                Inlets
                              </Typography>
                            </AccordionSummary>
                            <AccordionDetails sx={{ px: 0, pb: 2, pt: 0 }}>
                              <Stack
                                spacing={1.5}
                                className="no-scrollbar"
                                sx={{
                                  maxHeight: (data.inletPlacements || []).length > 4 ? 300 : "none",
                                  overflowY: "auto",
                                  pt: 1.5,
                                  pr: (data.inletPlacements || []).length > 4 ? 1 : 0,
                                }}
                              >
                                {(data.inletPlacements || []).map(
                                  (placement, index) => {
                                    const currentILStr =
                                      activeILRaw[placement.id] !== undefined
                                        ? activeILRaw[placement.id]
                                        : getDerivedIL(
                                          placement.verticalOffsetMeters ?? 0,
                                          placement.diameterMm ?? 150,
                                          placement.side,
                                          "inlet",
                                        ).toFixed(3);
                                    const validation = getPipeILValidation(
                                      "inlet",
                                      placement.diameterMm ?? 150,
                                      currentILStr,
                                      placement.side,
                                    );

                                    return (
                                      <Box key={placement.id}>
                                          <Stack direction="row" spacing={1} alignItems="center" sx={{ width: "100%" }}>
                                          <FormControl
                                            sx={{ minWidth: 0, flex: 1 }}
                                            size="small"
                                          >
                                            <InputLabel>{`Inlet ${index + 1}`}</InputLabel>
                                            <Select
                                              label={`Inlet ${index + 1}`}
                                              value={placement.side}
                                              onChange={(event) =>
                                                handlePipeSideChange(
                                                  "inlet",
                                                  index,
                                                  event.target.value as PipePlacementSide,
                                                )
                                              }
                                            >
                                              {INLET_OUTLET_SIDE_OPTIONS.map((option) => (
                                                <MenuItem key={option.value} value={option.value}>
                                                  {option.label}
                                                </MenuItem>
                                              ))}
                                            </Select>
                                          </FormControl>
                                          <FormControl size="small" sx={{ minWidth: 0, flex: 1 }}>
                                              <InputLabel>Diameter (mm)</InputLabel>
                                              <Select
                                                label="Diameter (mm)"
                                                value={placement.diameterMm ?? 150}
                                                onChange={(event) =>
                                                  handlePipeDiameterChange(
                                                    "inlet",
                                                    placement.id,
                                                    Number(event.target.value),
                                                  )
                                                }
                                              >
                                                {availablePipeDiameters.map((diameter) => (
                                                  <MenuItem key={diameter} value={diameter}>
                                                    {diameter} mm
                                                  </MenuItem>
                                                ))}
                                              </Select>
                                            </FormControl>
                                            <TextField
                                              size="small"
                                              label="IL (m)"
                                              type="number"
                                              error={!validation.valid}
                                              value={currentILStr}
                                              onChange={(event) => {
                                                const value = event.target.value;
                                                setActiveILRaw((prev) => ({
                                                  ...prev,
                                                  [placement.id]: value,
                                                }));
                                                const ilM = Number(value);
                                                if (
                                                  !Number.isNaN(ilM) &&
                                                  value.trim() !== ""
                                                ) {
                                                  handlePipeInvertLevelChange(
                                                    "inlet",
                                                    placement.id,
                                                    ilM,
                                                  );
                                                }
                                              }}
                                              sx={{ width: 72, flexShrink: 0 }}
                                              inputProps={{
                                                step: 0.001,
                                                inputMode: "decimal",
                                                pattern: "[0-9]*[.]?[0-9]{0,3}",
                                              }}
                                            />
                                            <IconButton
                                              color="error"
                                              sx={{ flexShrink: 0, p: 0.5 }}
                                              onClick={() =>
                                                handleDeletePipe(
                                                  "inlet",
                                                  placement.id,
                                                )
                                              }
                                            >
                                              <Trash2 size={22} />
                                            </IconButton>
                                          </Stack>
                                        {!validation.valid && (
                                          <Typography
                                            variant="caption"
                                            color="error"
                                            sx={{
                                              display: "block",
                                              mt: 0.5,
                                              lineHeight: 1.2,
                                            }}
                                          >
                                            {validation.message}
                                          </Typography>
                                        )}
                                        {validation.minBound !== null &&
                                          validation.maxBound !== null && (
                                            <Typography
                                              variant="caption"
                                              color="text.secondary"
                                              sx={{
                                                display: "block",
                                                mt: 0.5,
                                                lineHeight: 1.2,
                                              }}
                                            >
                                              Allowed range:{" "}
                                              {validation.minBound.toFixed(3)} –{" "}
                                              {validation.maxBound.toFixed(3)} m
                                            </Typography>
                                          )}
                                      </Box>
                                    );
                                  },
                                )}
                              </Stack>
                            </AccordionDetails>
                          </Accordion>
                          <Button
                            fullWidth
                            variant="outlined"
                            startIcon={<Plus size={16} />}
                            onClick={() => handleAddPipe("inlet")}
                            disabled={(data.inletPlacements || []).length >= 5}
                            sx={{ mt: 1 }}
                          >
                            Add Inlet
                          </Button>

                          <Accordion
                            variant="outlined"
                            expanded={expandedAccordion === "outlets"}
                            onChange={handleAccordionChange("outlets")}
                            disableGutters
                            sx={{
                              border: "none",
                              bgcolor: "transparent",
                              "&:before": { display: "none" },
                            }}
                          >
                            <AccordionSummary
                              expandIcon={<ChevronDown size={18} />}
                              sx={{ px: 0 }}
                            >
                              <Typography variant="subtitle2">
                                Outlets
                              </Typography>
                            </AccordionSummary>
                            <AccordionDetails sx={{ px: 0, pb: 2, pt: 0 }}>
                              <Stack
                                spacing={1.5}
                                className="no-scrollbar"
                                sx={{
                                  maxHeight: (data.outletPlacements || []).length > 4 ? 300 : "none",
                                  overflowY: "auto",
                                  pt: 1.5,
                                  pr: (data.outletPlacements || []).length > 4 ? 1 : 0,
                                }}
                              >
                                {(data.outletPlacements || []).map(
                                  (placement, index) => {
                                    const currentILStr = getDerivedIL(
                                      placement.verticalOffsetMeters ?? 0,
                                      placement.diameterMm ?? 150,
                                      placement.side,
                                      "outlet",
                                    ).toFixed(3);
                                    const validation = getPipeILValidation(
                                      "outlet",
                                      placement.diameterMm ?? 150,
                                      currentILStr,
                                      placement.side,
                                    );

                                    return (
                                      <Box key={placement.id}>
                                          <Stack direction="row" spacing={1} alignItems="center" sx={{ width: "100%" }}>
                                          <FormControl sx={{ minWidth: 0, flex: 1 }} size="small">
                                            <InputLabel>{`Outlet ${index + 1}`}</InputLabel>
                                            <Select
                                              label={`Outlet ${index + 1}`}
                                              value={placement.side}
                                              onChange={(event) =>
                                                handlePipeSideChange("outlet", index, event.target.value as PipePlacementSide)
                                              }
                                            >
                                              {INLET_OUTLET_SIDE_OPTIONS.map((option) => (
                                                <MenuItem key={option.value} value={option.value}>
                                                  {option.label}
                                                </MenuItem>
                                              ))}
                                            </Select>
                                          </FormControl>
                                            <FormControl size="small" sx={{ minWidth: 0, flex: 1 }}>
                                              <InputLabel>Diameter (mm)</InputLabel>
                                              <Select
                                                label="Diameter (mm)"
                                                value={placement.diameterMm ?? 150}
                                                onChange={(event) =>
                                                  handlePipeDiameterChange("outlet", placement.id, Number(event.target.value))
                                                }
                                              >
                                                {availablePipeDiameters.map((diameter) => (
                                                  <MenuItem key={diameter} value={diameter}>{diameter} mm</MenuItem>
                                                ))}
                                              </Select>
                                            </FormControl>
                                            <TextField
                                              size="small"
                                              label="IL (m)"
                                              type="number"
                                              disabled
                                              error={!validation.valid}
                                              value={currentILStr}
                                              sx={{ width: 72, flexShrink: 0 }}
                                              inputProps={{ step: 0.01 }}
                                            />
                                            <IconButton
                                              color="error"
                                              sx={{ flexShrink: 0, p: 0.5 }}
                                              onClick={() => handleDeletePipe("outlet", placement.id)}
                                            >
                                              <Trash2 size={22} />
                                            </IconButton>
                                          </Stack>
                                        {!validation.valid && (
                                          <Typography
                                            variant="caption"
                                            color="error"
                                            sx={{
                                              display: "block",
                                              mt: 0.5,
                                              lineHeight: 1.2,
                                            }}
                                          >
                                            {validation.message}
                                          </Typography>
                                        )}
                                        {validation.minBound !== null &&
                                          validation.maxBound !== null && (
                                            <Typography
                                              variant="caption"
                                              color="text.secondary"
                                              sx={{
                                                display: "block",
                                                mt: 0.5,
                                                lineHeight: 1.2,
                                              }}
                                            >
                                              Allowed range:{" "}
                                              {validation.minBound.toFixed(3)} –{" "}
                                              {validation.maxBound.toFixed(3)} m
                                            </Typography>
                                          )}
                                      </Box>
                                    );
                                  },
                                )}
                              </Stack>
                            </AccordionDetails>
                          </Accordion>
                          <Button
                            fullWidth
                            variant="outlined"
                            startIcon={<Plus size={16} />}
                            onClick={() => handleAddPipe("outlet")}
                            disabled={(data.outletPlacements || []).length >= 5}
                            sx={{ mt: 1 }}
                          >
                            Add Outlet
                          </Button>

                          <Accordion
                            variant="outlined"
                            expanded={expandedAccordion === "manholes"}
                            onChange={handleAccordionChange("manholes")}
                            disableGutters
                            sx={{
                              border: "none",
                              bgcolor: "transparent",
                              "&:before": { display: "none" },
                            }}
                          >
                            <AccordionSummary
                              expandIcon={<ChevronDown size={18} />}
                              sx={{ px: 0 }}
                            >
                              <Typography variant="subtitle2">
                                Manholes
                              </Typography>
                            </AccordionSummary>
                            <AccordionDetails sx={{ px: 0, pb: 2, pt: 0 }}>
                              <Stack
                                spacing={1.5}
                                className="no-scrollbar"
                                sx={{
                                  maxHeight: (data.manholePlacements || []).length > 4 ? 300 : "none",
                                  overflowY: "auto",
                                  pt: 1.5,
                                  pr: (data.manholePlacements || []).length > 4 ? 1 : 0,
                                }}
                              >
                                {(data.manholePlacements || []).map(
                                  (placement, index) => (
                                    <Stack
                                      key={placement.id}
                                      direction="row"
                                      spacing={1}
                                      alignItems="center"
                                    >
                                      <FormControl
                                        sx={{ minWidth: 0, flex: 1 }}
                                        size="small"
                                      >
                                        <InputLabel>{`Manhole ${index + 1}`}</InputLabel>
                                        <Select
                                          label={`Manhole ${index + 1}`}
                                          value={placement.shape ?? "circular"}
                                          onChange={(event) =>
                                            handlePipeShapeChange(
                                              "manhole",
                                              placement.id,
                                              event.target.value as
                                              | "circular"
                                              | "rectangular",
                                            )
                                          }
                                        >
                                          <MenuItem value="circular">
                                            Circular
                                          </MenuItem>
                                          <MenuItem value="rectangular">
                                            Rectangular
                                          </MenuItem>
                                        </Select>
                                      </FormControl>
                                        <IconButton
                                          color="error"
                                          sx={{ flexShrink: 0, p: 0.5 }}
                                          onClick={() => handleDeletePipe("manhole", placement.id)}
                                        >
                                          <Trash2 size={22} />
                                        </IconButton>
                                    </Stack>
                                  ),
                                )}
                              </Stack>
                            </AccordionDetails>
                          </Accordion>
                          <Button
                            fullWidth
                            variant="outlined"
                            startIcon={<Plus size={16} />}
                            onClick={() => handleAddPipe("manhole")}
                            disabled={(data.manholePlacements || []).length >= 5}
                            sx={{ mt: 1 }}
                          >
                            Add Manhole
                          </Button>
                        </Stack>
                      )}

                  {continueError && (
                    <Alert severity="error">{continueError}</Alert>
                  )}
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, lg: 8 }}>
            <Card sx={{ overflow: "hidden", borderRadius: 3 }}>
              <Box
                sx={{
                  position: "relative",
                  minHeight: { xs: 520, lg: 760 },
                  bgcolor: "grey.100",
                }}
              >
                {loading ? (
                  <>
                    {actionButtons}
                    <Box
                      sx={{
                        minHeight: { xs: 520, lg: 760 },
                        display: "grid",
                        placeItems: "center",
                      }}
                    >
                      <CircularProgress />
                    </Box>
                  </>
                ) : (
                  <Box
                    sx={{
                      height: { xs: 520, lg: 760 },
                      width: "100%",
                      overflow: "hidden",
                      borderRadius: 0,
                    }}
                  >
                    <StormwaterTank3D
                      rows={model.rows}
                      columns={model.columns}
                      stacks={model.stacks}
                      length={model.length}
                      width={model.width}
                      height={model.height}
                      backfillDepth={model.backfillDepth}
                      inletCount={Number(data.numberOfInlets ?? 0)}
                      outletCount={Number(data.numberOfOutlets ?? 0)}
                      manholeCount={Number(data.numberOfManholes ?? 0)}
                      inletPlacements={data.inletPlacements}
                      outletPlacements={data.outletPlacements}
                      manholePlacements={data.manholePlacements}
                      onPipeVerticalOffsetChange={
                        handlePipeVerticalOffsetChange
                      }
                      onPipeOffsetChange={handlePipeOffsetChange}
                      onPipeCrossOffsetChange={handlePipeCrossOffsetChange}
                      onPipeSideChange={handlePipeSideUpdate}
                      onPipeDiameterChange={handlePipeDiameterChange}
                      onPipeInvertLevelChange={handlePipeInvertLevelChange}
                      geometryLabels={{
                        finishedSurfaceLevelMm:
                          geometry?.finished_surface_level || 100000,
                        outletInvertLevelMm:
                          geometry?.outlet_invert_level ?? null,
                        minimumCoverDepthMm:
                          geometry?.minimum_cover_depth ?? null,
                        coverDepthMm: geometry?.cover_depth ?? null,
                        stackLengthMm: geometry?.stack_length ?? null,
                        stackNumber: geometry?.stack_number ?? null,
                        availableDepthToInvertAz: data.availableDepthToInvertAz,
                      }}
                      suspendDimensionLabels={
                        layoutOpen || materialsOpen || pipeConfigOpen
                      }
                      actionButtons={actionButtons}
                    />
                  </Box>
                )}
              </Box>
            </Card>
          </Grid>
        </Grid>
      </Stack>

      <Dialog
        open={layoutOpen}
        onClose={() => setLayoutOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle sx={{ pr: 1.5 }}>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
          >
            <Typography variant="h6">System Layout & Volumes</Typography>
            <IconButton onClick={() => setLayoutOpen(false)}>
              <X size={18} />
            </IconButton>
          </Stack>
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <Typography variant="subtitle2">System Layout</Typography>
            <Stack spacing={1.5}>
              <StatCard
                label="Metres Wide"
                value={
                  materials?.metres_wide == null
                    ? "-"
                    : materials.metres_wide.toFixed(2)
                }
                helper="Overall footprint width"
              />
              <StatCard
                label="Metres Long"
                value={
                  materials?.metres_long == null
                    ? "-"
                    : materials.metres_long.toFixed(2)
                }
                helper="Overall footprint length"
              />
              <StatCard
                label="Cubes Wide"
                value={String(materials?.cubes_wide ?? "-")}
              />
              <StatCard
                label="Cubes Long"
                value={String(materials?.cubes_long ?? "-")}
              />
            </Stack>

            <Typography variant="subtitle2" sx={{ pt: 1 }}>
              Volumes
            </Typography>
            <Stack spacing={1.5}>
              <StatCard
                label="Tank Storage"
                value={formatMetric(materials?.tank_storage, "m3")}
              />
              <StatCard
                label="System Footprint"
                value={formatMetric(materials?.system_footprint, "m2")}
              />
              <StatCard
                label="Excavation Volume"
                value={formatMetric(materials?.excavation_volume, "m3")}
              />
            </Stack>
          </Stack>
        </DialogContent>
      </Dialog>

      <Dialog
        open={materialsOpen}
        onClose={() => setMaterialsOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle sx={{ pr: 1.5 }}>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
          >
            <Typography variant="h6">Material Takeoff</Typography>
            <IconButton onClick={() => setMaterialsOpen(false)}>
              <X size={18} />
            </IconButton>
          </Stack>
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={1.5}>
            <StatCard
              label="Full Cubes"
              value={String(materials?.no_full_cubes ?? "-")}
            />
            <StatCard
              label="Half Cubes"
              value={String(materials?.no_half_cubes ?? "-")}
            />
            <StatCard
              label="Half Side Plates"
              value={String(materials?.no_half_side_plates ?? "-")}
            />
            <StatCard
              label="Full Side Plates"
              value={String(materials?.no_full_side_plates ?? "-")}
            />
            <StatCard
              label="Double Clips"
              value={String(materials?.no_double_clips ?? "-")}
            />
            <StatCard
              label="Single Clips"
              value={String(materials?.no_single_clips ?? "-")}
            />
            <StatCard
              label="Non-woven Geotextile"
              value={formatMetric(materials?.no_non_woven_geotextile, "m2")}
            />
            <StatCard
              label="Liner Required"
              value={formatMetric(materials?.liner_required, "m2")}
            />
            <StatCard
              label="initial_backfill_required"
              value={String(materials?.initial_backfill_required ?? "-")}
            />
            <StatCard
              label="final_backfill_required"
              value={String(materials?.final_backfill_required ?? "-")}
            />
          </Stack>
        </DialogContent>
      </Dialog>

      <Dialog
        open={pipeConfigOpen}
        onClose={() => setPipeConfigOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle sx={{ pr: 1.5 }}>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
          >
            <Typography variant="h6">Pipe Positions</Typography>
            <IconButton onClick={() => setPipeConfigOpen(false)}>
              <X size={18} />
            </IconButton>
          </Stack>
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={3}>
            <Box>
              <Typography variant="subtitle2" sx={{ mb: 1.5 }}>
                Inlets
              </Typography>
              <Stack
                spacing={1.5}
                className="no-scrollbar"
                sx={{
                  maxHeight: (data.inletPlacements || []).length > 4 ? 300 : "none",
                  overflowY: "auto",
                  pt: 1.5,
                  pr: (data.inletPlacements || []).length > 4 ? 1 : 0,
                }}
              >
                {(data.inletPlacements || []).map((placement, index) => {
                  const currentILStr =
                    activeILRaw[placement.id] !== undefined
                      ? activeILRaw[placement.id]
                      : getDerivedIL(
                        placement.verticalOffsetMeters ?? 0,
                        placement.diameterMm ?? 150,
                        placement.side,
                        "inlet",
                      ).toFixed(3);
                  const validation = getPipeILValidation(
                    "inlet",
                    placement.diameterMm ?? 150,
                    currentILStr,
                    placement.side,
                  );

                  return (
                    <Box key={placement.id}>
                      <Stack
                        direction={{ xs: "column", sm: "row" }}
                        spacing={1}
                        alignItems={{ xs: "stretch", sm: "center" }}
                      >
                        <FormControl
                          sx={{
                            minWidth: 0,
                            width: { xs: "100%", sm: 115 },
                            flexShrink: 1,
                          }}
                          size="small"
                        >
                          <InputLabel>{`Inlet ${index + 1}`}</InputLabel>
                          <Select
                            label={`Inlet ${index + 1}`}
                            value={placement.side}
                            onChange={(event) =>
                              handlePipeSideChange(
                                "inlet",
                                index,
                                event.target.value as PipePlacementSide,
                              )
                            }
                          >
                            {INLET_OUTLET_SIDE_OPTIONS.map((option) => (
                              <MenuItem key={option.value} value={option.value}>
                                {option.label}
                              </MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                        <Stack
                          direction="row"
                          spacing={1}
                          alignItems="center"
                          sx={{ flex: 1 }}
                        >
                          <FormControl
                            size="small"
                            sx={{ minWidth: 0, flex: 1 }}
                          >
                            <InputLabel>Diameter (mm)</InputLabel>
                            <Select
                              label="Diameter (mm)"
                              value={placement.diameterMm ?? 150}
                              onChange={(event) =>
                                handlePipeDiameterChange(
                                  "inlet",
                                  placement.id,
                                  Number(event.target.value),
                                )
                              }
                            >
                              {availablePipeDiameters.map((diameter) => (
                                <MenuItem key={diameter} value={diameter}>
                                  {diameter} mm
                                </MenuItem>
                              ))}
                            </Select>
                          </FormControl>
                          <TextField
                            size="small"
                            label="IL (m)"
                            type="number"
                            error={!validation.valid}
                            value={currentILStr}
                            onChange={(event) => {
                              const value = event.target.value;
                              setActiveILRaw((prev) => ({
                                ...prev,
                                [placement.id]: value,
                              }));
                              const ilM = Number(value);
                              if (
                                !Number.isNaN(ilM) &&
                                value.trim() !== ""
                              ) {
                                handlePipeInvertLevelChange(
                                  "inlet",
                                  placement.id,
                                  ilM,
                                );
                              }
                            }}
                            sx={{ width: 80, flexShrink: 0 }}
                            inputProps={{
                              step: 0.001,
                              inputMode: "decimal",
                              pattern: "[0-9]*[.]?[0-9]{0,3}",
                            }}
                          />
                          <IconButton
                            color="error"
                            sx={{ flexShrink: 0, p: 0.5 }}
                            onClick={() =>
                              handleDeletePipe("inlet", placement.id)
                            }
                          >
                            <Trash2 size={22} />
                          </IconButton>
                        </Stack>
                      </Stack>
                      {!validation.valid && (
                        <Typography
                          variant="caption"
                          color="error"
                          sx={{ display: "block", mt: 0.5, lineHeight: 1.2 }}
                        >
                          {validation.message}
                        </Typography>
                      )}
                      {validation.minBound !== null &&
                        validation.maxBound !== null && (
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ display: "block", mt: 0.5, lineHeight: 1.2 }}
                          >
                            Allowed range: {validation.minBound.toFixed(3)} –{" "}
                            {validation.maxBound.toFixed(3)} m
                          </Typography>
                        )}
                    </Box>
                  );
                })}
              </Stack>
              <Button
                fullWidth
                variant="outlined"
                startIcon={<Plus size={16} />}
                onClick={() => handleAddPipe("inlet")}
                disabled={(data.inletPlacements || []).length >= 5}
                sx={{ mt: 1.5 }}
              >
                Add Inlet
              </Button>
            </Box>

            <Box>
              <Typography variant="subtitle2" sx={{ mb: 1.5 }}>
                Outlets
              </Typography>
              <Stack
                spacing={1.5}
                className="no-scrollbar"
                sx={{
                  maxHeight: (data.outletPlacements || []).length > 4 ? 300 : "none",
                  overflowY: "auto",
                  pt: 1.5,
                  pr: (data.outletPlacements || []).length > 4 ? 1 : 0,
                }}
              >
                {(data.outletPlacements || []).map((placement, index) => {
                  const currentILStr = getDerivedIL(
                    placement.verticalOffsetMeters ?? 0,
                    placement.diameterMm ?? 150,
                    placement.side,
                    "outlet",
                  ).toFixed(3);
                  const validation = getPipeILValidation(
                    "outlet",
                    placement.diameterMm ?? 150,
                    currentILStr,
                    placement.side,
                  );

                  return (
                    <Box key={placement.id}>
                      <Stack
                        direction={{ xs: "column", sm: "row" }}
                        spacing={1}
                        alignItems={{ xs: "stretch", sm: "center" }}
                      >
                        <FormControl
                          sx={{
                            minWidth: 0,
                            width: { xs: "100%", sm: 115 },
                            flexShrink: 1,
                          }}
                          size="small"
                        >
                          <InputLabel>{`Outlet ${index + 1}`}</InputLabel>
                          <Select
                            label={`Outlet ${index + 1}`}
                            value={placement.side}
                            onChange={(event) =>
                              handlePipeSideChange(
                                "outlet",
                                index,
                                event.target.value as PipePlacementSide,
                              )
                            }
                          >
                            {INLET_OUTLET_SIDE_OPTIONS.map((option) => (
                              <MenuItem key={option.value} value={option.value}>
                                {option.label}
                              </MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                        <Stack
                          direction="row"
                          spacing={1}
                          alignItems="center"
                          sx={{ flex: 1 }}
                        >
                          <FormControl
                            size="small"
                            sx={{ minWidth: 0, flex: 1 }}
                          >
                            <InputLabel>Diameter (mm)</InputLabel>
                            <Select
                              label="Diameter (mm)"
                              value={placement.diameterMm ?? 150}
                              onChange={(event) =>
                                handlePipeDiameterChange(
                                  "outlet",
                                  placement.id,
                                  Number(event.target.value),
                                )
                              }
                            >
                              {availablePipeDiameters.map((diameter) => (
                                <MenuItem key={diameter} value={diameter}>
                                  {diameter} mm
                                </MenuItem>
                              ))}
                            </Select>
                          </FormControl>
                          <TextField
                            size="small"
                            label="IL (m)"
                            type="number"
                            disabled
                            error={!validation.valid}
                            value={currentILStr}
                            sx={{ width: 80, flexShrink: 0 }}
                            inputProps={{ step: 0.01 }}
                          />
                          <IconButton
                            color="error"
                            sx={{ flexShrink: 0, p: 0.5 }}
                            onClick={() =>
                              handleDeletePipe("outlet", placement.id)
                            }
                          >
                            <Trash2 size={22} />
                          </IconButton>
                        </Stack>
                      </Stack>
                      {!validation.valid && (
                        <Typography
                          variant="caption"
                          color="error"
                          sx={{ display: "block", mt: 0.5, lineHeight: 1.2 }}
                        >
                          {validation.message}
                        </Typography>
                      )}
                      {validation.minBound !== null &&
                        validation.maxBound !== null && (
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ display: "block", mt: 0.5, lineHeight: 1.2 }}
                          >
                            Allowed range: {validation.minBound.toFixed(3)} –{" "}
                            {validation.maxBound.toFixed(3)} m
                          </Typography>
                        )}
                    </Box>
                  );
                })}
              </Stack>
              <Button
                fullWidth
                variant="outlined"
                startIcon={<Plus size={16} />}
                onClick={() => handleAddPipe("outlet")}
                disabled={(data.outletPlacements || []).length >= 5}
                sx={{ mt: 1.5 }}
              >
                Add Outlet
              </Button>
            </Box>

            <Box>
              <Typography variant="subtitle2" sx={{ mb: 1.5 }}>
                Manholes
              </Typography>
              <Stack
                spacing={1.5}
                className="no-scrollbar"
                sx={{
                  maxHeight: (data.manholePlacements || []).length > 4 ? 300 : "none",
                  overflowY: "auto",
                  pt: 1.5,
                  pr: (data.manholePlacements || []).length > 4 ? 1 : 0,
                }}
              >
                {(data.manholePlacements || []).map((placement, index) => (
                  <Stack
                    key={placement.id}
                    direction={{ xs: "column", sm: "row" }}
                    spacing={1}
                    alignItems={{ xs: "stretch", sm: "center" }}
                  >
                    <FormControl
                      sx={{
                        minWidth: 0,
                        flex: 1,
                      }}
                      size="small"
                    >
                      <InputLabel>{`Manhole ${index + 1}`}</InputLabel>
                      <Select
                        label={`Manhole ${index + 1}`}
                        value={placement.shape ?? "circular"}
                        onChange={(event) =>
                          handlePipeShapeChange(
                            "manhole",
                            placement.id,
                            event.target.value as "circular" | "rectangular",
                          )
                        }
                      >
                        <MenuItem value="circular">Circular</MenuItem>
                        <MenuItem value="rectangular">Rectangular</MenuItem>
                      </Select>
                    </FormControl>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <IconButton
                        color="error"
                        sx={{ flexShrink: 0, p: 0.5 }}
                        onClick={() =>
                          handleDeletePipe("manhole", placement.id)
                        }
                      >
                        <Trash2 size={22} />
                      </IconButton>
                    </Stack>
                  </Stack>
                ))}
              </Stack>
              <Button
                fullWidth
                variant="outlined"
                startIcon={<Plus size={16} />}
                onClick={() => handleAddPipe("manhole")}
                disabled={(data.manholePlacements || []).length >= 5}
                sx={{ mt: 1.5 }}
              >
                Add Manhole
              </Button>
            </Box>
          </Stack>
        </DialogContent>
      </Dialog>
    </Box>
  );
}
