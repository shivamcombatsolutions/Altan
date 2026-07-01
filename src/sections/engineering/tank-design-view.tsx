import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Snackbar,
  Stack,
  Switch,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { LoadingButton } from "@mui/lab";
import { Icon } from "@iconify/react";
import { ArrowLeft, BarChart3, Boxes, ChevronDown, Grid3X3, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { MegaVaultTank3D } from "../../components/MegaVaultTank3D";
import { useNavigate, useParams } from "react-router";
import { PipePlacement, PipePlacementSide, useAppData } from "../../context/DataContext";
import { FormProvider, RHFTextField } from "../../components/hook-form";
import { paths } from "../../routes/paths";
import {
  calculateMegaVaultOutputs,
  MegaVaultInputs,
} from "./tank-design-calculations";
import {
  calculateMegaVault,
  getMegaVaultCalculation,
  getMegaVaultBlueprint,
  saveMegaVaultMaterials,
} from "../../api/megavault";
import { updateModelBlueprint } from "../../api/blueprint";
import { validateMaxDecimals } from "../../utils/validation";

type FormValues = MegaVaultInputs;

type SnackbarState = {
  open: boolean;
  message: string;
  severity: "error" | "success" | "warning" | "info";
};

const numberField = () =>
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
    .typeError("Must be a number");

const schema = yup.object({
  targetEffectiveVolume: numberField().moreThan(0).required(),
  internalMegaVaultHeight: numberField()
    .moreThan(0)
    .max(3, "Max height is 3m")
    .required(),
  tankGrade: numberField().min(0).max(10).required(),
  directionOfTankGrade: yup
    .mixed<"left" | "right" | "top" | "bottom">()
    .oneOf(["left", "right", "top", "bottom"])
    .required(),
  maxStorageHeight: numberField().moreThan(0).required(),
  additionalModuleForHedChamber: yup.boolean().required(),
  subtractFilterBayVolume: numberField().min(0).required(),
  hedChamberVolume: numberField().min(0).required(),
  osdInvertLevel: numberField().min(0).required(),
  gridRows: numberField()
    .integer()
    .moreThan(0)
    .max(75, "Rows cannot exceed 75.")
    .required(),
  gridColumns: numberField()
    .integer()
    .moreThan(0)
    .max(75, "Columns cannot exceed 75.")
    .required(),
});

const directions = [
  { value: "left", label: "Left" },
  { value: "right", label: "Right" },
  { value: "top", label: "Top" },
  { value: "bottom", label: "Bottom" },
];

const MAX_GRID_DIMENSION = 75;
const GRID_CELL_WIDTH = 42;
const GRID_CELL_HEIGHT = 30;

const sections = [
  { key: "A", title: "Storage Requirement", color: "#0B5CFF" },
  { key: "B", title: "Tank Parameters", color: "#14479E" },
  { key: "C", title: "Tank Slope", color: "#00BCD4" },
  { key: "D", title: "Volume Adjustments", color: "#FF6B35" },
  { key: "E", title: "Grid Layout", color: "#2BB673" },
];

function safeNumber(value: unknown) {
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : 0;
}

const INLET_OUTLET_SIDE_OPTIONS: Array<{ value: PipePlacementSide; label: string }> = [
  { value: "west", label: "Left Side" },
  { value: "east", label: "Right Side" },
  { value: "north", label: "Front Side" },
  { value: "south", label: "Back Side" },
];

const PIPE_DIAMETER_OPTIONS = [100, 150, 225, 300, 375, 450, 525, 600, 750, 900, 1050];

const BLUEPRINT_SIDE_MAP: Record<PipePlacementSide, "front" | "back" | "left" | "right" | "top"> = {
  north: "front",
  south: "back",
  east: "right",
  west: "left",
  top: "top",
};

const REVERSE_BLUEPRINT_SIDE_MAP: Record<string, PipePlacementSide> = {
  front: "north",
  back: "south",
  right: "east",
  left: "west",
  top: "top",
};

function capitalizePipe(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function buildBlueprintPlacements(
  placements: PipePlacement[] | undefined,
  type: "inlet" | "outlet" | "manhole",
): any[] {
  return (placements || []).map((p) => ({
    side: BLUEPRINT_SIDE_MAP[p.side],
    type,
    horizontal_offset: Number(p.offsetMeters) || 0,
    vertical_offset: Number(p.verticalOffsetMeters) || 0,
    top_depth_offset: Number(p.crossOffsetMeters) || 0,
    invert_level: Number(p.invert_level) || 0,
    ...(type === "manhole" ? { manhole_shape: p.shape ?? "circular" } : {}),
  }));
}

function newPipePlacement(
  prefix: "inlet" | "outlet" | "manhole",
  index: number,
  side: PipePlacementSide,
): PipePlacement {
  return {
    id: `${prefix}-${index + 1}`,
    side,
    offsetMeters: 0,
    crossOffsetMeters: 0,
    verticalOffsetMeters: 0,
    diameterMm: 150,
    invert_level: 0,
    shape: prefix === "manhole" ? "rectangular" : "circular",
  };
}

function alignPipePlacementsToDefault(
  placements: PipePlacement[] | undefined,
  prefix: "inlet" | "outlet" | "manhole",
): PipePlacement[] {
  const defaultSide: PipePlacementSide =
    prefix === "inlet" ? "west" : prefix === "outlet" ? "south" : "top";

  return (placements || []).map((placement, index) => ({
    ...placement,
    id: placement.id || `${prefix}-${index + 1}`,
    side: placement.side || defaultSide,
    offsetMeters: 0,
    crossOffsetMeters: 0,
    verticalOffsetMeters: 0,
    diameterMm: Number.isFinite(Number(placement.diameterMm))
      ? Number(placement.diameterMm)
      : 150,
    invert_level: Number.isFinite(Number(placement.invert_level))
      ? Number(placement.invert_level)
      : 0,
    shape:
      prefix === "manhole"
        ? "rectangular"
        : placement.shape ?? "circular",
  }));
}

function ResultsTable({ title, rows }) {
  const fontFamily = "Inter, Roboto, sans-serif"; // 🔒 lock same font everywhere

  return (
    <Box
      sx={{
        p: 2,
        border: "1px solid",
        borderColor: "divider",
        borderRadius: 2,
        height: "100%",
      }}
    >
      {/* Heading */}
      <Typography
        sx={{
          fontFamily,
          fontSize: "0.95rem",
          fontWeight: 600,
          color: "text.primary",
          mb: 2,
        }}
      >
        {title}
      </Typography>

      {rows.map((row, index) => (
        <Box
          key={index}
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            py: 0.9,
            borderBottom: index !== rows.length - 1 ? "1px solid" : "none",
            borderColor: "divider",
          }}
        >
          {/* Label */}
          <Typography
            sx={{
              fontFamily,
              fontSize: "0.8rem",
              fontWeight: 400,
              color: "text.secondary",
            }}
          >
            {row.label}
          </Typography>

          {/* Value */}
          <Typography
            sx={{
              fontFamily,
              fontSize: "0.85rem",
              fontWeight: 500,
              color: "text.primary",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {row.value}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}

type GridCellProps = {
  index: number;
  isSelected: boolean;
  onMouseDownCell: (index: number) => void;
  onMouseEnterCell: (index: number) => void;
  onMouseUpCell: () => void;
};

type GridPosition = {
  row: number;
  column: number;
};

const GridCell = memo(function GridCell({
  index,
  isSelected,
  onMouseDownCell,
  onMouseEnterCell,
  onMouseUpCell,
}: GridCellProps) {
  return (
    <Box
      onMouseDown={() => onMouseDownCell(index)}
      onMouseEnter={() => onMouseEnterCell(index)}
      onMouseUp={onMouseUpCell}
      sx={{
        width: GRID_CELL_WIDTH,
        height: GRID_CELL_HEIGHT,
        position: "relative",
        borderRadius: 0,
        border: "1px solid",
        borderColor: isSelected ? "#b9b9b9" : "#cfcfcf",
        bgcolor: isSelected ? "#cfcfcf" : "#E6F2FF",
        cursor: "pointer",
        transition: "all 0.15s ease",
        boxSizing: "border-box",
        overflow: "hidden",

        "&:hover": {
          borderColor: isSelected ? "#5f6b6d" : "primary.main",
          bgcolor: isSelected ? "#c7c7c7" : "#d6e9ff",
        },

        // dashed inner border (same as before)
        "&::before": isSelected
          ? {
            content: '""',
            position: "absolute",
            inset: 2,
            border: "1.5px dashed #444",
            pointerEvents: "none",
          }
          : {},

        // 👇 NEW: common corner style
        "& .corner": {
          position: "absolute",
          width: 5,
          height: 5,
          bgcolor: "#f7f7f7",
          border: "2px solid #1f1f1f",
          boxSizing: "border-box",
          pointerEvents: "none",
        },

        "& .tl": { top: 4.1, left: 4.1 },
        "& .tr": { top: 4.1, right: 4.1 },
        "& .bl": { bottom: 4.1, left: 4.1 },
        "& .br": { bottom: 4.1, right: 4.1 },
      }}
    >
      {/* 👇 NEW: real corner elements */}
      {isSelected && (
        <>
          <Box className="corner tl" />
          <Box className="corner tr" />
          <Box className="corner bl" />
          <Box className="corner br" />
          <Box
            sx={{
              position: "absolute",
              height: "1px",
              width: GRID_CELL_WIDTH,
              top: 0,
              left: 0,
              right: 0,
              bgcolor: "common.white",
              zIndex: 0,
            }}
          />
          <Box
            sx={{
              position: "absolute",
              height: "1px",
              width: GRID_CELL_WIDTH,
              bottom: 0,
              left: 0,
              right: 0,
              bgcolor: "common.white",
              zIndex: 0,
            }}
          />
        </>
      )}
    </Box>
  );
});

export function TankDesignView() {
  const navigate = useNavigate();
  const { projectId } = useParams();
  const { data, updateData } = useAppData();
  const [snackbar, setSnackbar] = useState<SnackbarState>({
    open: false,
    message: "",
    severity: "info",
  });
  const [selectedCells, setSelectedCells] = useState<number[]>([]);
  const [resultsOpen, setResultsOpen] = useState(false);
  const [view3D, setView3D] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartPositionRef = useRef<GridPosition | null>(null);
  const dragBaseSelectionRef = useRef<number[]>([]);
  const dragModeRef = useRef<"add" | "remove">("add");
  const previousGridSizeRef = useRef({ rows: 50, columns: 50 });
  const skipGridRemapRef = useRef(false);

  const dataRef = useRef(data);
  useEffect(() => {
    dataRef.current = data;
  });

  const [currentTab, setCurrentTab] = useState<"design" | "pipes">("design");
  const [activeILRaw, setActiveILRaw] = useState<Record<string, string>>({});
  const [expandedAccordion, setExpandedAccordion] = useState<string | null>("inlets");
  const [continueLoading, setContinueLoading] = useState(false);
  const [continueError, setContinueError] = useState<string | null>(null);

  const handleAccordionChange = (panel: string) => (_event: React.SyntheticEvent, isExpanded: boolean) => {
    setExpandedAccordion(isExpanded ? panel : null);
  };

  const knownVolume =
    data.knowsVolume === "yes"
      ? "true"
      : data.knowsVolume === "no"
        ? "false"
        : localStorage.getItem("valueknownn");

  const targetEffectiveVolume =
    knownVolume === "true"
      ? safeNumber(
        data.targetVolume ?? localStorage.getItem("targetVolume") ?? 0,
      )
      : safeNumber(
        data.volumeRequired ?? localStorage.getItem("volumeRequired") ?? 0,
      );

  const methods = useForm<FormValues>({
    resolver: yupResolver(schema),
    mode: "onChange",
    defaultValues: {
      targetEffectiveVolume:
        data.megaVaultTargetEffectiveVolume || targetEffectiveVolume,
      internalMegaVaultHeight: data.megaVaultInternalHeight || 1.5,
      tankGrade: data.megaVaultTankGrade || 0,
      directionOfTankGrade:
        (data.megaVaultTankGradeDirection as FormValues["directionOfTankGrade"]) ||
        "left",
      maxStorageHeight: data.megaVaultMaxStorageHeight || 1.5,
      additionalModuleForHedChamber:
        data.megaVaultAdditionalModuleForHed || false,
      subtractFilterBayVolume: data.megaVaultSubtractFilterBayVolume || 0,
      hedChamberVolume: data.megaVaultHedChamberVolume || 0,
      osdInvertLevel: data.megaVaultOsdInvertLevel || 0,
      gridRows: data.megaVaultGridRows || 50,
      gridColumns: data.megaVaultGridColumns || 50,
      selectedModules: data.megaVaultSelectedNumberOfModules || 0,
    },
  });

  const [appliedGridSize, setAppliedGridSize] = useState(() => ({
    rows: Math.min(
      MAX_GRID_DIMENSION,
      Math.max(1, Number(data.megaVaultGridRows) || 50),
    ),
    columns: Math.min(
      MAX_GRID_DIMENSION,
      Math.max(1, Number(data.megaVaultGridColumns) || 50),
    ),
  }));

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { isSubmitting, isValid },
  } = methods;

  const values = useWatch({ control }) as FormValues;
  const gridRows = appliedGridSize.rows;
  const gridColumns = appliedGridSize.columns;
  const totalGridCells = gridRows * gridColumns;

  useEffect(() => {
    const previousGrid = previousGridSizeRef.current;

    if (skipGridRemapRef.current) {
      previousGridSizeRef.current = { rows: gridRows, columns: gridColumns };
      skipGridRemapRef.current = false;
      return;
    }

    if (
      previousGrid.rows === gridRows &&
      previousGrid.columns === gridColumns
    ) {
      return;
    }

    setSelectedCells((prev) => {
      const remapped = prev
        .map((cellIndex) => {
          const rowIndex = Math.floor(cellIndex / previousGrid.columns);
          const columnIndex = cellIndex % previousGrid.columns;

          if (rowIndex >= gridRows || columnIndex >= gridColumns) {
            return null;
          }

          return rowIndex * gridColumns + columnIndex;
        })
        .filter((cellIndex): cellIndex is number => cellIndex != null);

      return Array.from(new Set(remapped));
    });

    previousGridSizeRef.current = { rows: gridRows, columns: gridColumns };
  }, [gridColumns, gridRows]);

  const commitGridDimension = useCallback(
    (key: "rows" | "columns", rawValue: string) => {
      const fallbackValue = appliedGridSize[key];
      const parsedValue = Number(rawValue);

      if (!Number.isFinite(parsedValue) || parsedValue <= 0) {
        if (key === "rows") {
          setValue("gridRows", fallbackValue, {
            shouldValidate: true,
            shouldDirty: true,
          });
        } else {
          setValue("gridColumns", fallbackValue, {
            shouldValidate: true,
            shouldDirty: true,
          });
        }
        return;
      }

      const clampedValue = Math.min(
        MAX_GRID_DIMENSION,
        Math.max(1, Math.trunc(parsedValue)),
      );
      const hasChanged = clampedValue !== appliedGridSize[key];

      if (hasChanged) {
        skipGridRemapRef.current = true;
        setSelectedCells([]);
        setIsDragging(false);
        dragStartCellRef.current = null;
        dragBaseSelectionRef.current = [];
        updateData({
          inletPlacements: alignPipePlacementsToDefault(
            data.inletPlacements as PipePlacement[] | undefined,
            "inlet",
          ),
          outletPlacements: alignPipePlacementsToDefault(
            data.outletPlacements as PipePlacement[] | undefined,
            "outlet",
          ),
          manholePlacements: alignPipePlacementsToDefault(
            data.manholePlacements as PipePlacement[] | undefined,
            "manhole",
          ),
        } as any);
      }

      if (key === "rows") {
        setValue("gridRows", clampedValue, {
          shouldValidate: true,
          shouldDirty: true,
        });
        setAppliedGridSize((prev) => ({ ...prev, rows: clampedValue }));
      } else {
        setValue("gridColumns", clampedValue, {
          shouldValidate: true,
          shouldDirty: true,
        });
        setAppliedGridSize((prev) => ({ ...prev, columns: clampedValue }));
      }
    },
    [appliedGridSize, setValue],
  );

  useEffect(() => {
    const stopDragging = () => {
      setIsDragging(false);
      dragStartPositionRef.current = null;
    };

    window.addEventListener("mouseup", stopDragging);

    return () => {
      window.removeEventListener("mouseup", stopDragging);
    };
  }, []);

  useEffect(() => {
    if (knownVolume === "true") {
      setValue("targetEffectiveVolume", targetEffectiveVolume, {
        shouldValidate: true,
        shouldDirty: false,
      });
    }
  }, [knownVolume, setValue, targetEffectiveVolume]);

  useEffect(() => {
    const hydrateMegaVault = async () => {
      if (!projectId) {
        return;
      }

      // Use ref so we read current context values as fallback without
      // making context fields dependencies (which would cause infinite re-runs).
      const ctx = dataRef.current;
      const ctxTargetVolume =
        ctx.knowsVolume === "yes" || (ctx.knowsVolume !== "no" && localStorage.getItem("valueknownn") === "true")
          ? safeNumber(ctx.targetVolume ?? localStorage.getItem("targetVolume") ?? 0)
          : safeNumber(ctx.volumeRequired ?? localStorage.getItem("volumeRequired") ?? 0);

      try {
        const response = await getMegaVaultCalculation(projectId);

        if (!response || typeof response !== "object") {
          return;
        }

        const inputData = response.input ?? response;
        const outputData = response.output ?? response;

        const responseGrid = Array.isArray(inputData.grid)
          ? inputData.grid
          : [];
        const responseRows =
          Number(inputData.rows ?? responseGrid.length ?? 0) || 0;
        const responseCols =
          Number(
            inputData.cols ??
            inputData.columns ??
            responseGrid?.[0]?.length ??
            0,
          ) || 0;
        const headChamberValue =
          inputData.head_chamber ??
          inputData.headChamber ??
          (ctx.megaVaultAdditionalModuleForHed ? "Yes" : "No");

        const nextValues: FormValues = {
          targetEffectiveVolume:
            Number(
              inputData.target_volume ??
              inputData.targetVolume ??
              ctx.megaVaultTargetEffectiveVolume ??
              ctxTargetVolume,
            ) || 0,
          internalMegaVaultHeight:
            Number(
              inputData.internal_height ??
              inputData.internalHeight ??
              ctx.megaVaultInternalHeight ??
              1.5,
            ) || 0,
          tankGrade:
            Number(
              inputData.tank_grade ??
              inputData.tankGrade ??
              ctx.megaVaultTankGrade ??
              0,
            ) || 0,
          directionOfTankGrade: (inputData.direction ??
            inputData.directionOfTankGrade ??
            ctx.megaVaultTankGradeDirection ??
            "left") as FormValues["directionOfTankGrade"],
          maxStorageHeight:
            Number(
              inputData.max_storage_height ??
              inputData.maxStorageHeight ??
              ctx.megaVaultMaxStorageHeight ??
              1.5,
            ) || 0,
          additionalModuleForHedChamber:
            String(headChamberValue).toLowerCase() === "yes" ||
            headChamberValue === true,
          subtractFilterBayVolume:
            Number(
              inputData.filter_volume ??
              inputData.filterVolume ??
              ctx.megaVaultSubtractFilterBayVolume ??
              0,
            ) || 0,
          hedChamberVolume:
            Number(
              inputData.hed_volume ??
              inputData.hedVolume ??
              ctx.megaVaultHedChamberVolume ??
              0,
            ) || 0,
          osdInvertLevel:
            Number(
              inputData.osd_invert_level ??
              inputData.osdInvertLevel ??
              ctx.megaVaultOsdInvertLevel ??
              0,
            ) || 0,
          gridRows: responseRows || ctx.megaVaultGridRows || 50,
          gridColumns: responseCols || ctx.megaVaultGridColumns || 50,
          selectedModules:
            Number(
              outputData.selected_modules ??
              outputData.selectedModules ??
              ctx.megaVaultSelectedNumberOfModules ??
              0,
            ) || 0,
          selectedCellIndexes: [],
        };
        const nextAppliedRows = Math.min(
          MAX_GRID_DIMENSION,
          Math.max(1, Number(nextValues.gridRows) || 50),
        );
        const nextAppliedColumns = Math.min(
          MAX_GRID_DIMENSION,
          Math.max(1, Number(nextValues.gridColumns) || 50),
        );

        const nextSelectedCells: number[] = [];

        if (responseGrid.length) {
          skipGridRemapRef.current = true;
          responseGrid.forEach((row: unknown, rowIndex: number) => {
            if (!Array.isArray(row)) return;

            row.forEach((cell: unknown, columnIndex: number) => {
              if (Number(cell) === 1) {
                nextSelectedCells.push(
                  rowIndex * (responseCols || nextValues.gridColumns) +
                  columnIndex,
                );
              }
            });
          });
        }

        reset(nextValues);
        setAppliedGridSize({
          rows: nextAppliedRows,
          columns: nextAppliedColumns,
        });
        setSelectedCells(nextSelectedCells);

        updateData({
          megaVaultTargetEffectiveVolume: nextValues.targetEffectiveVolume,
          megaVaultInternalHeight: nextValues.internalMegaVaultHeight,
          megaVaultTankGrade: nextValues.tankGrade,
          megaVaultTankGradeDirection: nextValues.directionOfTankGrade,
          megaVaultMaxStorageHeight: nextValues.maxStorageHeight,
          megaVaultAdditionalModuleForHed:
            nextValues.additionalModuleForHedChamber,
          megaVaultSubtractFilterBayVolume: nextValues.subtractFilterBayVolume,
          megaVaultHedChamberVolume: nextValues.hedChamberVolume,
          megaVaultOsdInvertLevel: nextValues.osdInvertLevel,
          megaVaultGridRows: nextValues.gridRows,
          megaVaultGridColumns: nextValues.gridColumns,
          megaVaultEffectiveStorageHeight:
            Number(
              outputData.effective_storage_height ??
              outputData.effectiveStorageHeight ??
              ctx.megaVaultEffectiveStorageHeight,
            ) || 0,
          megaVaultMinStorageHeight:
            Number(
              outputData.min_storage_height ??
              outputData.minStorageHeight ??
              ctx.megaVaultMinStorageHeight,
            ) || 0,
          megaVaultModulesToMeetTarget:
            Number(
              outputData.modules_required ??
              outputData.modulesToMeetTarget ??
              ctx.megaVaultModulesToMeetTarget,
            ) || 0,
          megaVaultSelectedNumberOfModules: nextSelectedCells.length,
          megaVaultProposedTotalVolume:
            Number(
              outputData.proposed_total_volume ??
              outputData.proposedTotalVolume ??
              ctx.megaVaultProposedTotalVolume,
            ) || 0,
          megaVaultProposedEffectiveVolume:
            Number(
              outputData.proposed_effective_volume ??
              outputData.proposedEffectiveVolume ??
              ctx.megaVaultProposedEffectiveVolume,
            ) || 0,
          megaVaultElevation:
            Number(
              Array.isArray(outputData.elevations)
                ? outputData.elevations[outputData.elevations.length - 1]
                : (outputData.elevation ?? ctx.megaVaultElevation),
            ) || 0,
          megaVaultSurfaceArea:
            Number(
              Array.isArray(outputData.surface_areas)
                ? outputData.surface_areas[outputData.surface_areas.length - 1]
                : (outputData.surface_area ?? ctx.megaVaultSurfaceArea),
            ) || 0,
          megaVaultBaseUnitTotalVolume:
            Number(
              outputData.total_volume_per_base ??
              outputData.totalVolumePerBaseUnit ??
              ctx.megaVaultBaseUnitTotalVolume,
            ) || 0,
          megaVaultBaseUnitEffectiveVolume:
            Number(
              outputData.effective_volume_per_base ??
              outputData.effectiveVolumePerBaseUnit ??
              ctx.megaVaultBaseUnitEffectiveVolume,
            ) || 0,
          tankLength:
            Number(
              outputData.tank_length ??
              outputData.tankLength ??
              ctx.tankLength,
            ) || 0,
          tankWidth:
            Number(
              outputData.tank_width ?? outputData.tankWidth ?? ctx.tankWidth,
            ) || 0,
        });
      } catch (error) {
        console.error("Fetch MegaVault calculation error:", error);
      }

      // Load saved pipe placements from blueprint — API data always wins;
      // context is only kept when the API returns nothing.
      // API response shape: { data: { inlet: [...], outlet: [...], manhole: [...] }, project_id: "..." }
      try {
        const blueprintResponse = await getMegaVaultBlueprint(projectId);
        const blueprintData = blueprintResponse?.data;

        const mapPlacements = (
          items: any[],
          type: "inlet" | "outlet" | "manhole",
        ): PipePlacement[] =>
          (items || []).map((item: any, idx: number) => ({
            id: `${type}-${idx + 1}`,
            side: (REVERSE_BLUEPRINT_SIDE_MAP[item.side] ?? (type === "manhole" ? "top" : "west")) as PipePlacementSide,
            offsetMeters: Number(item.horizontal_offset) || 0,
            verticalOffsetMeters: Number(item.vertical_offset) || 0,
            crossOffsetMeters: Number(item.top_depth_offset) || 0,
            diameterMm: Number(item.diameter) || 150,
            invert_level: Number(item.invert_level) || 0,
            shape: (item.manhole_shape ?? (type === "manhole" ? "rectangular" : "circular")) as "circular" | "rectangular",
          }));

        if (blueprintData && typeof blueprintData === "object") {
          const inlets = mapPlacements(blueprintData.inlet ?? [], "inlet");
          const outlets = mapPlacements(blueprintData.outlet ?? [], "outlet");
          const manholes = mapPlacements(blueprintData.manhole ?? [], "manhole");

          if (inlets.length > 0 || outlets.length > 0 || manholes.length > 0) {
            updateData({
              numberOfInlets: inlets.length,
              inletPlacements: inlets,
              numberOfOutlets: outlets.length,
              outletPlacements: outlets,
              numberOfManholes: manholes.length,
              manholePlacements: manholes,
            } as any);
          }
        }
      } catch (err) {
        console.warn("[Blueprint load error]", err);
      }
    };

    hydrateMegaVault();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, reset, updateData]);

  const outputs = useMemo(
    () =>
      calculateMegaVaultOutputs({
        ...values,
        selectedModules: selectedCells.length,
        selectedCellIndexes: selectedCells,
      }),
    [selectedCells, values],
  );

  const selectedCellSet = useMemo(
    () => new Set(selectedCells),
    [selectedCells],
  );

  const handleAddPipe = (type: "inlet" | "outlet" | "manhole") => {
    const countKey = `numberOf${capitalizePipe(type)}s` as keyof typeof data;
    const key = `${type}Placements` as keyof typeof data;
    const current = (data[key] as PipePlacement[]) || [];
    if (current.length >= 5) {
      return;
    }
    const defaultSide: PipePlacementSide =
      type === "inlet" ? "west" : type === "outlet" ? "south" : "top";
    const added = [...current, newPipePlacement(type, current.length, defaultSide)];
    updateData({ [countKey]: added.length, [key]: added } as any);
    setExpandedAccordion(`${type}s`);
  };

  const handleDeletePipe = (type: "inlet" | "outlet" | "manhole", id: string) => {
    const countKey = `numberOf${capitalizePipe(type)}s` as keyof typeof data;
    const key = `${type}Placements` as keyof typeof data;
    const next = ((data[key] as PipePlacement[]) || []).filter((p) => p.id !== id);
    updateData({ [countKey]: next.length, [key]: next } as any);
  };

  const handlePipeSideChange = (
    type: "inlet" | "outlet" | "manhole",
    index: number,
    side: PipePlacementSide,
  ) => {
    const key = `${type}Placements` as keyof typeof data;
    const placements = [...((data[key] as PipePlacement[]) || [])];
    placements[index] = { ...placements[index], side };
    updateData({ [key]: placements } as any);
  };

  const handlePipeDiameterChange = (
    type: "inlet" | "outlet" | "manhole",
    id: string,
    diameterMm: number,
  ) => {
    const key = `${type}Placements` as keyof typeof data;
    const next = ((data[key] as PipePlacement[]) || []).map((p) =>
      p.id === id ? { ...p, diameterMm } : p,
    );
    updateData({ [key]: next } as any);
  };

  const handlePipeOffsetChange = (
    type: "inlet" | "outlet" | "manhole",
    id: string,
    offsetMeters: number,
  ) => {
    const key = `${type}Placements` as keyof typeof data;
    const next = ((data[key] as PipePlacement[]) || []).map((p) =>
      p.id === id ? { ...p, offsetMeters } : p,
    );
    updateData({ [key]: next } as any);
  };

  const handlePipeVerticalOffsetChange = (
    type: "inlet" | "outlet" | "manhole",
    id: string,
    verticalOffsetMeters: number,
  ) => {
    const key = `${type}Placements` as keyof typeof data;
    const next = ((data[key] as PipePlacement[]) || []).map((p) =>
      p.id === id ? { ...p, verticalOffsetMeters } : p,
    );
    updateData({ [key]: next } as any);
  };

  const handlePipeCrossOffsetChange = (
    type: "inlet" | "outlet" | "manhole",
    id: string,
    crossOffsetMeters: number,
  ) => {
    const key = `${type}Placements` as keyof typeof data;
    const next = ((data[key] as PipePlacement[]) || []).map((p) =>
      p.id === id ? { ...p, crossOffsetMeters } : p,
    );
    updateData({ [key]: next } as any);
  };

  const handlePipeInvertLevelChange = (
    type: "inlet" | "outlet" | "manhole",
    id: string,
    invert_level: number,
  ) => {
    const key = `${type}Placements` as keyof typeof data;
    const next = ((data[key] as PipePlacement[]) || []).map((p) =>
      p.id === id ? { ...p, invert_level } : p,
    );
    updateData({ [key]: next } as any);
  };

  const handlePipeShapeChange = (id: string, shape: "circular" | "rectangular") => {
    const next = (data.manholePlacements || []).map((p) =>
      p.id === id ? { ...p, shape } : p,
    );
    updateData({ manholePlacements: next });
  };

  const handleContinueToValidation = async () => {
    if (!projectId) {
      setContinueError("Project ID not found.");
      return;
    }
    setContinueLoading(true);
    setContinueError(null);
    try {
      await updateModelBlueprint(projectId, {
        data: [
          ...buildBlueprintPlacements(data.inletPlacements, "inlet"),
          ...buildBlueprintPlacements(data.outletPlacements, "outlet"),
          ...buildBlueprintPlacements(data.manholePlacements, "manhole"),
        ],
      });
      navigate(paths.engineering.validation(projectId));
    } catch (err: any) {
      setContinueError(err?.message || "Unable to save pipe placements. Please try again.");
    } finally {
      setContinueLoading(false);
    }
  };

  const remapSelectionToGrid = useCallback(
    (
      selection: number[],
      previousRows: number,
      previousColumns: number,
      nextRows: number,
      nextColumns: number,
    ) =>
      selection
        .map((cellIndex) => {
          const rowIndex = Math.floor(cellIndex / previousColumns);
          const columnIndex = cellIndex % previousColumns;

          if (
            rowIndex < 0 ||
            columnIndex < 0 ||
            rowIndex >= previousRows ||
            columnIndex >= previousColumns ||
            rowIndex >= nextRows ||
            columnIndex >= nextColumns
          ) {
            return null;
          }

          return rowIndex * nextColumns + columnIndex;
        })
        .filter((cellIndex): cellIndex is number => cellIndex != null),
    [],
  );

  const getRectangleCells = (
    startPosition: GridPosition,
    endPosition: GridPosition,
  ) => {
    const minRow = Math.min(startPosition.row, endPosition.row);
    const maxRow = Math.max(startPosition.row, endPosition.row);
    const minColumn = Math.min(startPosition.column, endPosition.column);
    const maxColumn = Math.max(startPosition.column, endPosition.column);
    const rectangleCells: number[] = [];

    for (let row = minRow; row <= maxRow; row += 1) {
      for (let column = minColumn; column <= maxColumn; column += 1) {
        rectangleCells.push(row * gridColumns + column);
      }
    }

    return rectangleCells;
  };

  const applyRectangleSelection = useCallback(
    (currentPosition: GridPosition) => {
      const startPosition = dragStartPositionRef.current;

      if (!startPosition) {
        return;
      }

      const rectangleCells = getRectangleCells(startPosition, currentPosition);
      const baseSelection = new Set(dragBaseSelectionRef.current);

      if (dragModeRef.current === "add") {
        rectangleCells.forEach((cell) => baseSelection.add(cell));
      } else {
        rectangleCells.forEach((cell) => baseSelection.delete(cell));
      }

      setSelectedCells(Array.from(baseSelection));
    },
    [gridColumns],
  );

  const expandGridWhileDragging = useCallback(
    (currentPosition: GridPosition) => {
      if (!isDragging) {
        return currentPosition;
      }

      const shouldAddRow =
        currentPosition.row === gridRows - 1 && gridRows < MAX_GRID_DIMENSION;
      const shouldAddColumn =
        currentPosition.column === gridColumns - 1 &&
        gridColumns < MAX_GRID_DIMENSION;

      if (!shouldAddRow && !shouldAddColumn) {
        return currentPosition;
      }

      const nextRows = shouldAddRow ? gridRows + 1 : gridRows;
      const nextColumns = shouldAddColumn ? gridColumns + 1 : gridColumns;
      const remappedSelected = remapSelectionToGrid(
        selectedCells,
        gridRows,
        gridColumns,
        nextRows,
        nextColumns,
      );
      const remappedBaseSelection = remapSelectionToGrid(
        dragBaseSelectionRef.current,
        gridRows,
        gridColumns,
        nextRows,
        nextColumns,
      );

      skipGridRemapRef.current = true;
      previousGridSizeRef.current = { rows: nextRows, columns: nextColumns };
      setSelectedCells(remappedSelected);
      dragBaseSelectionRef.current = remappedBaseSelection;
      setAppliedGridSize({ rows: nextRows, columns: nextColumns });
      if (shouldAddRow) {
        setValue("gridRows", nextRows, {
          shouldValidate: true,
          shouldDirty: true,
        });
      }

      if (shouldAddColumn) {
        setValue("gridColumns", nextColumns, {
          shouldValidate: true,
          shouldDirty: true,
        });
      }

      return currentPosition;
    },
    [
      gridColumns,
      gridRows,
      isDragging,
      remapSelectionToGrid,
      selectedCells,
      setValue,
    ],
  );

  const handleCellMouseDown = useCallback(
    (index: number) => {
      const position = {
        row: Math.floor(index / gridColumns),
        column: index % gridColumns,
      };

      setIsDragging(true);
      dragStartPositionRef.current = position;
      dragBaseSelectionRef.current = selectedCells;
      dragModeRef.current = selectedCells.includes(index) ? "remove" : "add";
      applyRectangleSelection(position);
    },
    [applyRectangleSelection, gridColumns, selectedCells],
  );

  const handleCellMouseEnter = useCallback(
    (index: number) => {
      if (!isDragging) {
        return;
      }

      const position = {
        row: Math.floor(index / gridColumns),
        column: index % gridColumns,
      };

      const nextPosition = expandGridWhileDragging(position);
      applyRectangleSelection(nextPosition);
    },
    [applyRectangleSelection, expandGridWhileDragging, gridColumns, isDragging],
  );

  const handleCellMouseUp = useCallback(() => {
    setIsDragging(false);
    dragStartPositionRef.current = null;
  }, []);

  const buildGridMatrix = () => {
    const selectedSet = new Set(selectedCells);

    return Array.from({ length: gridRows }, (_, rowIndex) =>
      Array.from({ length: gridColumns }, (_, columnIndex) =>
        selectedSet.has(rowIndex * gridColumns + columnIndex) ? 1 : 0,
      ),
    );
  };

  const onSubmit = handleSubmit(async (formValues) => {
    if (!projectId) {
      setSnackbar({
        open: true,
        message: "Project ID is missing.",
        severity: "error",
      });
      return;
    }

    const payload = {
      cols: gridColumns,
      rows: gridRows,
      grid: buildGridMatrix(),
      direction: formValues.directionOfTankGrade,
      filter_volume: Number(formValues.subtractFilterBayVolume || 0),
      head_chamber: formValues.additionalModuleForHedChamber ? "Yes" : "No",
      hed_volume: Number(formValues.hedChamberVolume || 0),
      internal_height: Number(formValues.internalMegaVaultHeight || 0),
      max_storage_height: Number(formValues.maxStorageHeight || 0),
      osd_invert_level: Number(formValues.osdInvertLevel || 0),
      tank_grade: Number(formValues.tankGrade || 0),
      target_volume: Number(formValues.targetEffectiveVolume || 0),
    } as const;

    let calculatedResponse: any = null;

    try {
      calculatedResponse = await calculateMegaVault(projectId, payload);
    } catch (error: any) {
      setSnackbar({
        open: true,
        message:
          error?.details ||
          error?.error?.message ||
          error?.message ||
          "MegaVault calculation failed.",
        severity: "error",
      });
      return;
    }

    updateData({
      megaVaultTargetEffectiveVolume: formValues.targetEffectiveVolume,
      megaVaultInternalHeight: formValues.internalMegaVaultHeight,
      megaVaultTankGrade: formValues.tankGrade,
      megaVaultTankGradeDirection: formValues.directionOfTankGrade,
      megaVaultMaxStorageHeight: formValues.maxStorageHeight,
      megaVaultAdditionalModuleForHed: formValues.additionalModuleForHedChamber,
      megaVaultSubtractFilterBayVolume: formValues.subtractFilterBayVolume,
      megaVaultHedChamberVolume: formValues.hedChamberVolume,
      megaVaultOsdInvertLevel: formValues.osdInvertLevel,
      megaVaultGridCells: totalGridCells,
      megaVaultGridRows: gridRows,
      megaVaultGridColumns: gridColumns,
      megaVaultEffectiveStorageHeight:
        Number(
          calculatedResponse?.effective_storage_height ??
          calculatedResponse?.output?.effective_storage_height ??
          calculatedResponse?.effectiveStorageHeight ??
          outputs.effectiveStorageHeight,
        ) || 0,
      megaVaultMinStorageHeight:
        Number(
          calculatedResponse?.min_storage_height ??
          calculatedResponse?.output?.min_storage_height ??
          calculatedResponse?.minStorageHeight ??
          outputs.minStorageHeight,
        ) || 0,
      megaVaultModulesToMeetTarget:
        Number(
          calculatedResponse?.modules_to_meet_target ??
          calculatedResponse?.modules_required ??
          calculatedResponse?.output?.modules_required ??
          calculatedResponse?.modulesToMeetTarget ??
          outputs.modulesToMeetEffectiveVolumeTarget,
        ) || 0,
      megaVaultSelectedNumberOfModules: selectedCells.length,
      megaVaultProposedTotalVolume:
        Number(
          calculatedResponse?.proposed_total_volume ??
          calculatedResponse?.output?.proposed_total_volume ??
          calculatedResponse?.proposedTotalVolume ??
          outputs.proposedTotalVolume,
        ) || 0,
      megaVaultProposedEffectiveVolume:
        Number(
          calculatedResponse?.proposed_effective_volume ??
          calculatedResponse?.output?.proposed_effective_volume ??
          calculatedResponse?.proposedEffectiveVolume ??
          outputs.proposedEffectiveVolume,
        ) || 0,
      megaVaultElevation:
        Number(
          calculatedResponse?.elevation ??
          calculatedResponse?.osd_elevation ??
          calculatedResponse?.output?.elevations?.[
          calculatedResponse.output.elevations.length - 1
          ] ??
          outputs.elevation,
        ) || 0,
      megaVaultSurfaceArea:
        Number(
          calculatedResponse?.surface_area ??
          calculatedResponse?.output?.surface_areas?.[
          calculatedResponse.output.surface_areas.length - 1
          ] ??
          calculatedResponse?.surfaceArea ??
          outputs.surfaceArea,
        ) || 0,
      megaVaultBaseUnitTotalVolume:
        Number(
          calculatedResponse?.total_volume_per_base_unit ??
          calculatedResponse?.total_volume_per_base ??
          calculatedResponse?.output?.total_volume_per_base ??
          calculatedResponse?.totalVolumePerBaseUnit ??
          outputs.totalVolumePerBaseUnit,
        ) || 0,
      megaVaultBaseUnitEffectiveVolume:
        Number(
          calculatedResponse?.effective_volume_per_base_unit ??
          calculatedResponse?.effective_volume_per_base ??
          calculatedResponse?.output?.effective_volume_per_base ??
          calculatedResponse?.effectiveVolumePerBaseUnit ??
          outputs.effectiveVolumePerBaseUnit,
        ) || 0,
      tankLength:
        Number(
          calculatedResponse?.tank_length ??
          calculatedResponse?.output?.tank_length ??
          calculatedResponse?.tankLength ??
          outputs.tankLength,
        ) || 0,
      tankWidth:
        Number(
          calculatedResponse?.tank_width ??
          calculatedResponse?.output?.tank_width ??
          calculatedResponse?.tankWidth ??
          outputs.tankWidth,
        ) || 0,
      tankDepth:
        Number(
          calculatedResponse?.effective_storage_height ??
          calculatedResponse?.effectiveStorageHeight ??
          outputs.effectiveStorageHeight,
        ) || 0,
      targetStorageVolume: formValues.targetEffectiveVolume,
      megaVaultSelectedCells: selectedCells,
    });

    // Save materials summary (non-critical — don't block navigation on failure)
    try {
      const sel = new Set(selectedCells);
      let lwCount = 0;
      let ewCount = 0;
      for (const idx of selectedCells) {
        const col = idx % gridColumns;
        const row = Math.floor(idx / gridColumns);
        if (!sel.has((row - 1) * gridColumns + col)) lwCount++;
        if (!sel.has((row + 1) * gridColumns + col)) lwCount++;
        if (col === 0 || !sel.has(row * gridColumns + (col - 1))) ewCount++;
        if (!sel.has(row * gridColumns + (col + 1))) ewCount++;
      }
      await saveMegaVaultMaterials(projectId, {
        number_of_side_walls: lwCount + ewCount,
        long_walls: lwCount,
        end_walls: ewCount,
        full_cubes: selectedCells.length,
        number_of_inlets: data.inletPlacements?.length ?? 0,
        outlets: data.outletPlacements?.length ?? 0,
        manhole: data.manholePlacements?.length ?? 0,
      });
    } catch {
      // materials save failure is non-critical
    }

    if (data.moduleType === "MegaVault") {
      navigate(paths.engineering.validation(projectId));
    } else {
      navigate(paths.engineering.design3D(projectId));
    }
  });

  return (
    <Box sx={{ backgroundColor: "background.default", pb: 6 }}>
      <FormProvider methods={methods} onSubmit={onSubmit}>
        <Stack spacing={3}>
          <Card
            sx={{
              color: "common.white",
              borderRadius: 3,
              background: "linear-gradient(135deg, #003A8F 0%, #4DA6FF 100%)",
            }}
          >
            <CardContent sx={{ p: { xs: 3, md: 4 } }}>
              <Grid container spacing={3}>
                <Grid size={{ xs: 12, md: 3 }}>
                  <Typography variant="h6" sx={{ opacity: 0.92, mb: 1 }}>
                    Target Effective Volume
                  </Typography>
                  <Typography variant="h3" fontWeight={700}>
                    {safeNumber(values.targetEffectiveVolume).toFixed(2)} kL
                  </Typography>
                  <Typography variant="body1" sx={{ opacity: 0.9 }}>
                    {knownVolume === "true"
                      ? "From project setup"
                      : "From sizing workflow"}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 12, md: 3 }}>
                  <Typography variant="h6" sx={{ opacity: 0.92, mb: 1 }}>
                    Modules Selected
                  </Typography>
                  <Typography variant="h3" fontWeight={700}>
                    {selectedCells.length}
                  </Typography>
                  <Typography variant="body1" sx={{ opacity: 0.9 }}>
                    Interactive grid count
                  </Typography>
                </Grid>
                <Grid size={{ xs: 12, md: 3 }}>
                  <Typography variant="h6" sx={{ opacity: 0.92, mb: 1 }}>
                    Proposed Effective Volume
                  </Typography>
                  <Typography variant="h3" fontWeight={700}>
                    {outputs.proposedEffectiveVolume.toFixed(2)} kL
                  </Typography>
                  <Typography variant="body1" sx={{ opacity: 0.9 }}>
                    Frontend calculator output
                  </Typography>
                </Grid>
                <Grid size={{ xs: 12, md: 3 }}>
                  <Typography variant="h6" sx={{ opacity: 0.92, mb: 1 }}>
                    Tank Footprint
                  </Typography>
                  <Typography variant="h3" fontWeight={700}>
                    {outputs.surfaceArea.toFixed(2)} m2
                  </Typography>
                  <Typography variant="body1" sx={{ opacity: 0.9 }}>
                    Surface area estimate
                  </Typography>
                </Grid>
              </Grid>
            </CardContent>
          </Card>

          <Grid container spacing={3}>
            <Grid size={{ xs: 12, lg: 4 }}>
              <Card sx={{ borderRadius: 3 }}>
                <CardContent
                  sx={{
                    p: 0,
                    display: "flex",
                    flexDirection: "column",
                    height: { lg: 760 },
                  }}
                >
                  <Box sx={{ borderBottom: 1, borderColor: "divider", px: 2, pt: 1 }}>
                    <Tabs
                      value={currentTab}
                      onChange={(_, v) => setCurrentTab(v as "design" | "pipes")}
                    >
                      <Tab label="Design Inputs" value="design" />
                      <Tab label="Pipe Config" value="pipes" />
                    </Tabs>
                  </Box>
                  {currentTab === "design" && (
                    <Stack
                      spacing={2}
                      sx={{ maxHeight: { lg: 710 }, overflowY: "auto", p: 2 }}
                    >
                      <Box
                        sx={{
                          borderBottom: "1px solid",
                          borderColor: "divider",
                          pb: 2,
                        }}
                      >
                        <Stack
                          direction="row"
                          spacing={1.25}
                          alignItems="center"
                          sx={{ mb: 2 }}
                        >
                          <Box
                            sx={{
                              width: 28,
                              height: 28,
                              borderRadius: "50%",
                              display: "grid",
                              placeItems: "center",
                              fontWeight: 700,
                              fontSize: 13,
                              color: "common.white",
                              bgcolor: sections[0].color,
                            }}
                          >
                            A
                          </Box>
                          <Typography variant="subtitle1" fontWeight={700}>
                            {sections[0].title}
                          </Typography>
                        </Stack>
                        <RHFTextField
                          name="targetEffectiveVolume"
                          label="Target Effective Volume (kL)"
                          type="number"
                          inputProps={{
                            min: 0,
                            step: 0.001,
                            pattern: "[0-9]*[.]?[0-9]{0,3}",
                          }}
                          onWheel={(e) => e.target.blur()}
                        />
                      </Box>

                      <Box
                        sx={{
                          borderBottom: "1px solid",
                          borderColor: "divider",
                          pb: 2,
                        }}
                      >
                        <Stack
                          direction="row"
                          spacing={1.25}
                          alignItems="center"
                          sx={{ mb: 2 }}
                        >
                          <Box
                            sx={{
                              width: 28,
                              height: 28,
                              borderRadius: "50%",
                              display: "grid",
                              placeItems: "center",
                              fontWeight: 700,
                              fontSize: 13,
                              color: "common.white",
                              bgcolor: sections[1].color,
                            }}
                          >
                            B
                          </Box>
                          <Typography variant="subtitle1" fontWeight={700}>
                            {sections[1].title}
                          </Typography>
                        </Stack>
                        <Stack spacing={2}>
                          <RHFTextField
                            name="internalMegaVaultHeight"
                            label="Internal MegaVault Height (m)"
                            type="number"
                            inputProps={{
                              min: 0,
                              step: 0.001,
                              pattern: "[0-9]*[.]?[0-9]{0,3}",
                            }}
                            onWheel={(e) => e.target.blur()}
                          />

                          <RHFTextField
                            name="maxStorageHeight"
                            label="Max Storage Height (m)"
                            type="number"
                            inputProps={{
                              min: 0,
                              step: 0.001,
                              pattern: "[0-9]*[.]?[0-9]{0,3}",
                            }}
                            onWheel={(e) => e.target.blur()}
                          />
                        </Stack>
                      </Box>

                      <Box
                        sx={{
                          borderBottom: "1px solid",
                          borderColor: "divider",
                          pb: 2,
                        }}
                      >
                        <Stack
                          direction="row"
                          spacing={1.25}
                          alignItems="center"
                          sx={{ mb: 2 }}
                        >
                          <Box
                            sx={{
                              width: 28,
                              height: 28,
                              borderRadius: "50%",
                              display: "grid",
                              placeItems: "center",
                              fontWeight: 700,
                              fontSize: 13,
                              color: "common.white",
                              bgcolor: sections[2].color,
                            }}
                          >
                            C
                          </Box>
                          <Typography variant="subtitle1" fontWeight={700}>
                            {sections[2].title}
                          </Typography>
                        </Stack>
                        <Stack spacing={1.5} direction={"row"}>
                          <RHFTextField
                            name="tankGrade"
                            label="Tank Grade (%)"
                            type="number"
                            inputProps={{
                              min: 0,
                              step: 0.001,
                              pattern: "[0-9]*[.]?[0-9]{0,3}",
                            }}
                            onWheel={(e) => e.target.blur()}
                          />
                          <RHFTextField
                            name="directionOfTankGrade"
                            label="Grade Direction"
                            select
                          >
                            {directions.map((option) => (
                              <MenuItem key={option.value} value={option.value}>
                                {option.label}
                              </MenuItem>
                            ))}
                          </RHFTextField>
                        </Stack>
                      </Box>

                      <Box
                        sx={{
                          borderBottom: "1px solid",
                          borderColor: "divider",
                          pb: 2,
                        }}
                      >
                        <Stack
                          direction="row"
                          spacing={1.25}
                          alignItems="center"
                          sx={{ mb: 2 }}
                        >
                          <Box
                            sx={{
                              width: 28,
                              height: 28,
                              borderRadius: "50%",
                              display: "grid",
                              placeItems: "center",
                              fontWeight: 700,
                              fontSize: 13,
                              color: "common.white",
                              bgcolor: sections[3].color,
                            }}
                          >
                            D
                          </Box>
                          <Typography variant="subtitle1" fontWeight={700}>
                            {sections[3].title}
                          </Typography>
                        </Stack>
                        <Stack spacing={2}>
                          <RHFTextField
                            name="hedChamberVolume"
                            label="HED Chamber Volume (m3)"
                            type="number"
                            inputProps={{
                              min: 0,
                              step: 0.001,
                              pattern: "[0-9]*[.]?[0-9]{0,3}",
                            }}
                            onWheel={(e) => e.target.blur()}
                          />
                          <RHFTextField
                            name="subtractFilterBayVolume"
                            label="Filter Bay Volume (m3)"
                            type="number"
                            inputProps={{
                              min: 0,
                              step: 0.001,
                              pattern: "[0-9]*[.]?[0-9]{0,3}",
                            }}
                            onWheel={(e) => e.target.blur()}
                          />
                          <RHFTextField
                            name="osdInvertLevel"
                            label="OSD Invert Level"
                            type="number"
                            inputProps={{
                              min: 0,
                              step: 0.001,
                              pattern: "[0-9]*[.]?[0-9]{0,3}",
                            }}
                            onWheel={(e) => e.target.blur()}
                          />
                          <Controller
                            name="additionalModuleForHedChamber"
                            control={control}
                            render={({ field }) => (
                              <FormControlLabel
                                control={
                                  <Switch
                                    checked={field.value}
                                    onChange={(event) =>
                                      field.onChange(event.target.checked)
                                    }
                                  />
                                }
                                label="Additional module for HED chamber"
                                sx={{ m: 0 }}
                              />
                            )}
                          />
                        </Stack>
                      </Box>

                      <Box>
                        <Stack
                          direction="row"
                          spacing={1.25}
                          alignItems="center"
                          sx={{ mb: 2 }}
                        >
                          <Box
                            sx={{
                              width: 28,
                              height: 28,
                              borderRadius: "50%",
                              display: "grid",
                              placeItems: "center",
                              fontWeight: 700,
                              fontSize: 13,
                              color: "common.white",
                              bgcolor: sections[4].color,
                            }}
                          >
                            E
                          </Box>
                          <Typography variant="subtitle1" fontWeight={700}>
                            {sections[4].title}
                          </Typography>
                        </Stack>
                        <Stack spacing={1.5} direction={"row"}>
                          <RHFTextField
                            name="gridRows"
                            label="Rows"
                            type="number"
                            helperText={`Max ${MAX_GRID_DIMENSION}`}
                            inputProps={{
                              min: 1,
                              max: MAX_GRID_DIMENSION,
                              step: 1,
                            }}
                            onBlur={(event) => {
                              commitGridDimension("rows", event.target.value);
                            }}
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                event.preventDefault();
                                commitGridDimension(
                                  "rows",
                                  (event.target as HTMLInputElement).value,
                                );
                              }
                            }}
                            onWheel={(e) => e.target.blur()}
                          />
                          <RHFTextField
                            name="gridColumns"
                            label="Columns"
                            type="number"
                            helperText={`Max ${MAX_GRID_DIMENSION}`}
                            inputProps={{
                              min: 1,
                              max: MAX_GRID_DIMENSION,
                              step: 1,
                            }}
                            onBlur={(event) => {
                              commitGridDimension("columns", event.target.value);
                            }}
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                event.preventDefault();
                                commitGridDimension(
                                  "columns",
                                  (event.target as HTMLInputElement).value,
                                );
                              }
                            }}
                            onWheel={(e) => e.target.blur()}
                          />
                        </Stack>
                      </Box>

                      <Box
                        sx={{
                          p: 2,
                          borderRadius: 2,
                          bgcolor: "#0B4AA0",
                          color: "common.white",
                        }}
                      >
                        <Typography variant="subtitle2" sx={{ mb: 1 }}>
                          Quick Stats
                        </Typography>
                        <Stack spacing={1}>
                          <Stack direction="row" justifyContent="space-between">
                            <Typography variant="body2" sx={{ opacity: 0.85 }}>
                              Modules needed
                            </Typography>
                            <Typography variant="body2" fontWeight={700}>
                              {outputs.modulesToMeetEffectiveVolumeTarget}
                            </Typography>
                          </Stack>
                          <Stack direction="row" justifyContent="space-between">
                            <Typography variant="body2" sx={{ opacity: 0.85 }}>
                              Selected
                            </Typography>
                            <Typography variant="body2" fontWeight={700}>
                              {selectedCells.length}
                            </Typography>
                          </Stack>
                          <Stack direction="row" justifyContent="space-between">
                            <Typography variant="body2" sx={{ opacity: 0.85 }}>
                              Effective vol.
                            </Typography>
                            <Typography variant="body2" fontWeight={700}>
                              {outputs.proposedEffectiveVolume.toFixed(2)} kL
                            </Typography>
                          </Stack>
                        </Stack>
                      </Box>
                    </Stack>
                  )}
                  {currentTab === "pipes" && (
                    <Stack spacing={2} sx={{ maxHeight: { lg: 710 }, overflowY: "auto", p: 2 }}>
                      {/* Inlets */}
                      <Accordion variant="outlined" expanded={expandedAccordion === "inlets"} onChange={handleAccordionChange("inlets")} disableGutters
                        sx={{ border: "none", bgcolor: "transparent", "&:before": { display: "none" } }}
                      >
                        <AccordionSummary expandIcon={<ChevronDown size={18} />} sx={{ px: 0 }}>
                          <Typography variant="subtitle2">Inlets</Typography>
                        </AccordionSummary>
                        <AccordionDetails sx={{ px: 0, pb: 2, pt: 0 }}>
                          <Stack
                            spacing={1.5}
                            className="no-scrollbar"
                            sx={{
                              maxHeight: (data.inletPlacements || []).length > 4 ? 230 : "none",
                              overflowY: "auto",
                              pt: 1.5,
                              pr: (data.inletPlacements || []).length > 4 ? 1 : 0,
                            }}
                          >
                            {(data.inletPlacements || []).map((placement, index) => {
                              const ilStr = activeILRaw[placement.id] !== undefined
                                ? activeILRaw[placement.id]
                                : (placement.invert_level ?? 0).toFixed(3);
                              return (
                                <Box key={placement.id}>
                                  <Stack direction={{ xs: "column", sm: "row" }} spacing={1} alignItems={{ xs: "stretch", sm: "center" }}>
                                    <FormControl sx={{ minWidth: 0, width: { xs: "100%", sm: 130 }, flexShrink: 1 }} size="small">
                                      <InputLabel>{`Inlet ${index + 1}`}</InputLabel>
                                      <Select label={`Inlet ${index + 1}`} value={placement.side}
                                        onChange={(e) => handlePipeSideChange("inlet", index, e.target.value as PipePlacementSide)}
                                      >
                                        {INLET_OUTLET_SIDE_OPTIONS.map((opt) => (
                                          <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                                        ))}
                                      </Select>
                                    </FormControl>
                                    <Stack direction="row" spacing={1} alignItems="center" sx={{ flex: 1 }}>
                                      <FormControl size="small" sx={{ minWidth: 0, flex: 1 }}>
                                        <InputLabel>Diameter (mm)</InputLabel>
                                        <Select label="Diameter (mm)" value={placement.diameterMm ?? 150}
                                          onChange={(e) => handlePipeDiameterChange("inlet", placement.id, Number(e.target.value))}
                                        >
                                          {PIPE_DIAMETER_OPTIONS.map((d) => (
                                            <MenuItem key={d} value={d}>{d} mm</MenuItem>
                                          ))}
                                        </Select>
                                      </FormControl>
                                      <TextField
                                        size="small"
                                        label="IL (m)"
                                        type="number"
                                        value={ilStr}
                                        onChange={(e) => {
                                          const value = e.target.value;
                                          if (
                                            value === "" ||
                                            /^\d+(\.\d{0,3})?$/.test(value)
                                          ) {
                                            setActiveILRaw((prev) => ({
                                              ...prev,
                                              [placement.id]: value,
                                            }));

                                            const v = Number(value);

                                            if (!Number.isNaN(v) && value.trim() !== "") {
                                              handlePipeInvertLevelChange(
                                                "inlet",
                                                placement.id,
                                                v
                                              );
                                            }
                                          }
                                        }}
                                        onBlur={() =>
                                          setActiveILRaw((prev) => {
                                            const next = { ...prev };
                                            delete next[placement.id];
                                            return next;
                                          })
                                        }
                                        sx={{ width: 78, flexShrink: 0 }}
                                        inputProps={{
                                          step: 0.001,
                                          inputMode: "decimal",
                                          pattern: "[0-9]*[.]?[0-9]{0,3}",
                                        }}
                                      />
                                      <IconButton color="error" sx={{ flexShrink: 0, p: 0.5 }} onClick={() => handleDeletePipe("inlet", placement.id)}>
                                        <Trash2 size={20} />
                                      </IconButton>
                                    </Stack>
                                  </Stack>
                                </Box>
                              );
                            })}
                          </Stack>
                        </AccordionDetails>
                      </Accordion>
                      <Button fullWidth variant="outlined" startIcon={<Plus size={16} />} onClick={() => handleAddPipe("inlet")} disabled={(data.inletPlacements || []).length >= 5}>
                        Add Inlet
                      </Button>

                      {/* Outlets */}
                      <Accordion variant="outlined" expanded={expandedAccordion === "outlets"} onChange={handleAccordionChange("outlets")} disableGutters
                        sx={{ border: "none", bgcolor: "transparent", "&:before": { display: "none" } }}
                      >
                        <AccordionSummary expandIcon={<ChevronDown size={18} />} sx={{ px: 0 }}>
                          <Typography variant="subtitle2">Outlets</Typography>
                        </AccordionSummary>
                        <AccordionDetails sx={{ px: 0, pb: 2, pt: 0 }}>
                          <Stack
                            spacing={1.5}
                            className="no-scrollbar"
                            sx={{
                              maxHeight: (data.outletPlacements || []).length > 4 ? 230 : "none",
                              overflowY: "auto",
                              pt: 1.5,
                              pr: (data.outletPlacements || []).length > 4 ? 1 : 0,
                            }}
                          >
                            {(data.outletPlacements || []).map((placement, index) => (
                              <Box key={placement.id}>
                                <Stack direction={{ xs: "column", sm: "row" }} spacing={1} alignItems={{ xs: "stretch", sm: "center" }}>
                                  <FormControl sx={{ minWidth: 0, width: { xs: "100%", sm: 130 }, flexShrink: 1 }} size="small">
                                    <InputLabel>{`Outlet ${index + 1}`}</InputLabel>
                                    <Select label={`Outlet ${index + 1}`} value={placement.side}
                                      onChange={(e) => handlePipeSideChange("outlet", index, e.target.value as PipePlacementSide)}
                                    >
                                      {INLET_OUTLET_SIDE_OPTIONS.map((opt) => (
                                        <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                                      ))}
                                    </Select>
                                  </FormControl>
                                  <Stack direction="row" spacing={1} alignItems="center" sx={{ flex: 1 }}>
                                    <FormControl size="small" sx={{ minWidth: 0, flex: 1 }}>
                                      <InputLabel>Diameter (mm)</InputLabel>
                                      <Select label="Diameter (mm)" value={placement.diameterMm ?? 150}
                                        onChange={(e) => handlePipeDiameterChange("outlet", placement.id, Number(e.target.value))}
                                      >
                                        {PIPE_DIAMETER_OPTIONS.map((d) => (
                                          <MenuItem key={d} value={d}>{d} mm</MenuItem>
                                        ))}
                                      </Select>
                                    </FormControl>
                                    <TextField size="small" label="IL (m)" type="number" disabled
                                      value={(placement.invert_level ?? 0).toFixed(3)}
                                      sx={{ width: 78, flexShrink: 0 }} inputProps={{ step: 0.001 }}
                                    />
                                    <IconButton color="error" sx={{ flexShrink: 0, p: 0.5 }} onClick={() => handleDeletePipe("outlet", placement.id)}>
                                      <Trash2 size={20} />
                                    </IconButton>
                                  </Stack>
                                </Stack>
                              </Box>
                            ))}
                          </Stack>
                        </AccordionDetails>
                      </Accordion>
                      <Button fullWidth variant="outlined" startIcon={<Plus size={16} />} onClick={() => handleAddPipe("outlet")} disabled={(data.outletPlacements || []).length >= 5}>
                        Add Outlet
                      </Button>

                      {/* Manholes */}
                      <Accordion variant="outlined" expanded={expandedAccordion === "manholes"} onChange={handleAccordionChange("manholes")} disableGutters
                        sx={{ border: "none", bgcolor: "transparent", "&:before": { display: "none" } }}
                      >
                        <AccordionSummary expandIcon={<ChevronDown size={18} />} sx={{ px: 0 }}>
                          <Typography variant="subtitle2">Manholes</Typography>
                        </AccordionSummary>
                        <AccordionDetails sx={{ px: 0, pb: 2, pt: 0 }}>
                          <Stack
                            spacing={1.5}
                            className="no-scrollbar"
                            sx={{
                              maxHeight: (data.manholePlacements || []).length > 4 ? 230 : "none",
                              overflowY: "auto",
                              pt: 1.5,
                              pr: (data.manholePlacements || []).length > 4 ? 1 : 0,
                            }}
                          >
                            {(data.manholePlacements || []).map((placement, index) => (
                              <Box key={placement.id}>
                                <Stack direction={{ xs: "column", sm: "row" }} spacing={1} alignItems={{ xs: "stretch", sm: "center" }}>
                                  <TextField
                                    size="small"
                                    label={`Manhole ${index + 1}`}
                                    value="Rectangular"
                                    disabled
                                    sx={{ minWidth: 0, width: { xs: "100%", sm: 130 }, flexShrink: 1 }}
                                  />
                                  <Stack direction="row" spacing={1} alignItems="center" sx={{ flex: 1 }}>
                                    <IconButton color="error" sx={{ flexShrink: 0, p: 0.5 }} onClick={() => handleDeletePipe("manhole", placement.id)}>
                                      <Trash2 size={20} />
                                    </IconButton>
                                  </Stack>
                                </Stack>
                              </Box>
                            ))}
                          </Stack>
                        </AccordionDetails>
                      </Accordion>
                      <Button fullWidth variant="outlined" startIcon={<Plus size={16} />} onClick={() => handleAddPipe("manhole")} disabled={(data.manholePlacements || []).length >= 5}>
                        Add Manhole
                      </Button>
                    </Stack>
                  )}
                </CardContent>
              </Card>
            </Grid>

            <Grid size={{ xs: 12, lg: 8 }}>
              <Card sx={{ borderRadius: 3 }}>
                <CardContent
                  sx={{
                    p: { xs: 2, md: 3 },
                    display: "flex",
                    flexDirection: "column",
                    height: { lg: 760 },
                  }}
                >
                  <Stack spacing={2} sx={{ flexGrow: 1, minHeight: 0 }}>
                    <Stack
                      direction={{ xs: "column", sm: "row" }}
                      justifyContent="space-between"
                      alignItems={{ sm: "center" }}
                      spacing={2}
                    >
                      <Box>
                        <Typography variant="h5" fontWeight={700}>
                          Module Selection Grid
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {selectedCells.length} modules selected ·{" "}
                          {outputs.proposedEffectiveVolume.toFixed(2)} kL total
                        </Typography>
                      </Box>

                      <Stack
                        direction="row"
                        spacing={1}
                        flexWrap="wrap"
                        useFlexGap
                      >
                        {!view3D && (
                          <Tooltip title="Clear selected modules">
                            <IconButton
                              onClick={() => {
                                setSelectedCells([]);
                                setIsDragging(false);
                                dragStartPositionRef.current = null;
                              }}
                            >
                              <RotateCcw size={18} />
                            </IconButton>
                          </Tooltip>
                        )}
                        {!view3D && (
                          <LoadingButton
                            type="button"
                            variant="outlined"
                            color="inherit"
                            onClick={() => {
                              setSelectedCells(
                                Array.from(
                                  { length: totalGridCells },
                                  (_, index) => index,
                                ),
                              );
                              setIsDragging(false);
                              dragStartPositionRef.current = null;
                            }}
                          >
                            Select All
                          </LoadingButton>
                        )}
                        <LoadingButton
                          type="button"
                          variant="outlined"
                          color="primary"
                          startIcon={<BarChart3 size={16} />}
                          onClick={() => setResultsOpen(true)}
                        >
                          Results
                        </LoadingButton>
                        <LoadingButton
                          type="button"
                          variant={view3D ? "contained" : "outlined"}
                          color="primary"
                          startIcon={<Boxes size={16} />}
                          onClick={() => setView3D((prev) => !prev)}
                        >
                          {view3D ? "View Grid" : "View in 3D"}
                        </LoadingButton>
                      </Stack>
                    </Stack>

                    {view3D ? (
                      <Box
                        sx={{
                          width: "100%",
                          borderRadius: 2,
                          border: "1px solid",
                          borderColor: "divider",
                          flexGrow: 1,
                          minHeight: 0,
                          height: 560,
                          overflow: "hidden",
                        }}
                      >
                        <MegaVaultTank3D
                          selectedCells={selectedCells}
                          gridRows={gridRows}
                          gridColumns={gridColumns}
                          heightM={safeNumber(values.internalMegaVaultHeight) || 1.5}
                          inletCount={Number(data.numberOfInlets) || 0}
                          outletCount={Number(data.numberOfOutlets) || 0}
                          manholeCount={Number(data.numberOfManholes) || 0}
                          inletPlacements={data.inletPlacements || []}
                          outletPlacements={data.outletPlacements || []}
                          manholePlacements={data.manholePlacements || []}
                          onPipeOffsetChange={handlePipeOffsetChange}
                          onPipeVerticalOffsetChange={handlePipeVerticalOffsetChange}
                          onPipeCrossOffsetChange={handlePipeCrossOffsetChange}
                        />
                      </Box>
                    ) : (
                      <>
                        <Box
                          sx={{
                            width: "100%",
                            borderRadius: 2,
                            border: "1px solid",
                            borderColor: "divider",
                            p: 2,
                            bgcolor: "background.default",
                            flexGrow: 1,
                            minHeight: 0,
                            maxHeight: 900,
                            overflow: "auto",
                            userSelect: "none",
                          }}
                        >
                          <Box
                            sx={{
                              display: "grid",
                              gridTemplateColumns: `repeat(${gridColumns}, ${GRID_CELL_WIDTH}px)`,
                              gridAutoRows: `${GRID_CELL_HEIGHT}px`,
                              gap: 0,
                              alignContent: "start",
                              width: "max-content",
                              userSelect: "none",
                            }}
                          >
                            {Array.from({ length: totalGridCells }, (_, index) => (
                              <GridCell
                                key={index}
                                index={index}
                                isSelected={selectedCellSet.has(index)}
                                onMouseDownCell={handleCellMouseDown}
                                onMouseEnterCell={handleCellMouseEnter}
                                onMouseUpCell={handleCellMouseUp}
                              />
                            ))}
                          </Box>
                        </Box>

                        <Box
                          sx={{
                            p: 1.5,
                            borderRadius: 2,
                            bgcolor: "primary.lighter",
                            border: "1px solid",
                            borderColor: "primary.light",
                          }}
                        >
                          <Stack direction="row" spacing={1.25} alignItems="center">
                            <Grid3X3 size={16} />
                            <Typography variant="body2" color="text.secondary">
                              Tip: Click a module to toggle it, or click and drag
                              across the grid to select or deselect a row, path, or
                              block in one sweep.
                            </Typography>
                          </Stack>
                        </Box>
                      </>
                    )}
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          <Card sx={{ borderRadius: 3 }}>
            <CardContent>
              <Stack
                direction={{ xs: "column-reverse", sm: "row" }}
                justifyContent="space-between"
                spacing={2}
              >
                <LoadingButton
                  type="button"
                  variant="outlined"
                  color="primary"
                  startIcon={<ArrowLeft size={18} />}
                  onClick={() =>
                    currentTab === "pipes"
                      ? setCurrentTab("design")
                      : navigate(
                        knownVolume === "true"
                          ? paths.dashboard.management.projects.list
                          : paths.engineering.tankInputs(projectId!),
                      )
                  }
                >
                  {currentTab === "pipes" ? "Back to Design" : "Back"}
                </LoadingButton>
                {currentTab === "design" ? (
                  <LoadingButton
                    type="submit"
                    variant="contained"
                    color="primary"
                    loading={isSubmitting}
                    disabled={!isValid}
                    endIcon={
                      !isSubmitting ? (
                        <Icon icon="eva:arrow-forward-outline" width={18} />
                      ) : undefined
                    }
                  >
                    Continue
                  </LoadingButton>
                ) : (
                  <LoadingButton
                    type="button"
                    variant="contained"
                    color="primary"
                    loading={continueLoading}
                    disabled={!projectId}
                    onClick={handleContinueToValidation}
                    endIcon={
                      !continueLoading ? (
                        <Icon icon="eva:arrow-forward-outline" width={18} />
                      ) : undefined
                    }
                  >
                    Continue To Validation
                  </LoadingButton>
                )}
              </Stack>
              {continueError && currentTab === "pipes" && (
                <Alert severity="error" sx={{ mt: 2 }}>{continueError}</Alert>
              )}
            </CardContent>
          </Card>
        </Stack>
      </FormProvider>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <Alert
          onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
          severity={snackbar.severity}
          variant="filled"
          sx={{
            width: "100%",
            ...(snackbar.severity === "success" && {
              backgroundColor: "#0B5CFF",
              color: "white",
            }),
          }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>

      <Dialog
        open={resultsOpen}
        onClose={() => setResultsOpen(false)}
        fullWidth
        maxWidth="lg"
      >
        <DialogTitle
          sx={{
            bgcolor: "primary.main",
            color: "common.white",
            px: 2.5,
            py: 1.75,
            pr: 1.5,
          }}
        >
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
          >
            <Stack direction="row" spacing={1.25} alignItems="center">
              <BarChart3 size={18} />
              <Typography
                variant="subtitle2"
                sx={{
                  fontWeight: 700,
                  fontSize: "0.95rem",
                  letterSpacing: 0.2,
                }}
              >
                Volume Results & Validation
              </Typography>
            </Stack>
            <IconButton
              onClick={() => setResultsOpen(false)}
              sx={{ color: "common.white" }}
            >
              <X size={18} />
            </IconButton>
          </Stack>
        </DialogTitle>
        <DialogContent dividers sx={{ p: { xs: 2, md: 3.5 } }}>
          <Stack spacing={3}>
            <Grid container spacing={3}>
              <Grid size={{ xs: 12, md: 6 }}>
                <ResultsTable
                  title="Volume Results"
                  rows={[
                    {
                      label: "Modules Needed",
                      value: outputs.modulesToMeetEffectiveVolumeTarget,
                    },
                    { label: "Modules Selected", value: selectedCells.length },
                    {
                      label: "Total Volume Per Base Unit (kL)",
                      value: `${outputs.totalVolumePerBaseUnit.toFixed(3)} kL`,
                    },
                    {
                      label: "Effective Volume Per Base Unit (kL)",
                      value: `${outputs.effectiveVolumePerBaseUnit.toFixed(3)} kL`,
                    },
                    {
                      label: "Total Volume",
                      value: `${outputs.proposedTotalVolume.toFixed(3)} kL`,
                    },
                    {
                      label: "Effective Volume",
                      value: `${outputs.proposedEffectiveVolume.toFixed(3)} kL`,
                    },
                    {
                      label: "Volume Progress",
                      value:
                        safeNumber(values.targetEffectiveVolume) > 0
                          ? `${Math.min((outputs.proposedEffectiveVolume / safeNumber(values.targetEffectiveVolume)) * 100, 999).toFixed(0)}%`
                          : "0%",
                    },
                  ]}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <ResultsTable
                  title="Tank Dimensions"
                  rows={[
                    {
                      label: "Tank Length",
                      value: `${outputs.tankLength.toFixed(3)} m`,
                    },
                    {
                      label: "Tank Width",
                      value: `${outputs.tankWidth.toFixed(3)} m`,
                    },
                    {
                      label: "Min Storage Height",
                      value: `${outputs.minStorageHeight.toFixed(3)} m`,
                    },
                    {
                      label: "Effective Storage Height",
                      value: `${outputs.effectiveStorageHeight.toFixed(3)} m`,
                    },
                  ]}
                />
              </Grid>

              <Grid size={{ xs: 12, md: 6 }}>
                <Box>
                  <Typography
                    variant="subtitle2"
                    sx={{
                      color: "text.secondary",
                      fontWeight: 700,
                      letterSpacing: 0.2,
                    }}
                  >
                    Design Elevation & Surface Area
                  </Typography>
                  <TableContainer
                    sx={{
                      mt: 1.25,
                      borderRadius: 2,
                      border: "1px solid",
                      borderColor: "divider",
                      overflow: "hidden",
                    }}
                  >
                    <Table size="small">
                      <TableHead>
                        <TableRow sx={{ bgcolor: "action.hover" }}>
                          <TableCell
                            sx={{
                              fontSize: "0.8rem",
                              fontWeight: 600,
                              color: "text.secondary",
                            }}
                          >
                            Elevation
                          </TableCell>
                          <TableCell
                            align="right"
                            sx={{
                              fontSize: "0.8rem",
                              fontWeight: 600,
                              color: "text.secondary",
                            }}
                          >
                            Surface Area
                          </TableCell>
                        </TableRow>
                      </TableHead>

                      <TableBody>
                        {outputs.elevationProfile.map((row) => (
                          <TableRow key={row.level}>
                            {/* Label / Value (left column) */}
                            <TableCell
                              sx={{
                                fontSize: "0.85rem",
                                fontWeight: 500,
                                color: "text.primary",
                                fontVariantNumeric: "tabular-nums",
                                py: 1,
                              }}
                            >
                              {row.elevation.toFixed(3)} m
                            </TableCell>

                            {/* Value (right column) */}
                            <TableCell
                              align="right"
                              sx={{
                                fontSize: "0.85rem",
                                fontWeight: 500, // ⛔ remove random boldness
                                color: "text.primary",
                                fontVariantNumeric: "tabular-nums",
                                py: 1,
                              }}
                            >
                              {row.surfaceArea.toFixed(3)} m²
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Box>
              </Grid>
            </Grid>

            <Box>
              <Typography
                variant="subtitle2"
                sx={{
                  color: "text.secondary",
                  fontWeight: 700,
                  letterSpacing: 0.2,
                }}
              >
                Validation
              </Typography>
              <Alert
                severity={selectedCells.length > 0 ? "success" : "warning"}
                sx={{ mt: 1.25 }}
              >
                {selectedCells.length > 0
                  ? "Grid has selected modules and is ready for design review."
                  : "No modules selected."}
              </Alert>
            </Box>
          </Stack>
        </DialogContent>
      </Dialog>
    </Box>
  );
}
