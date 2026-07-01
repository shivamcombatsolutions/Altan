import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type SyntheticEvent,
} from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CircularProgress,
  Divider,
  InputAdornment,
  Snackbar,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import { Icon } from "@iconify/react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import * as yup from "yup";
import CustomBreadcrumbs from "../../components/custom-breadcrumbs/custom-breadcrumbs";
import {
  createIfdRegion,
  getIfdData,
  getIfdRegion,
  renameIfdRegion,
  updateIfdRegion,
  uploadIfdExcel,
} from "../../api/ifd";
import { getApiErrorMessage } from "../../utils/api-error";
import { paths } from "../../routes/paths";

type SourceMode = "coordinates" | "excel";

type IFDTableRow = {
  duration: string;
  aep63: string;
  aep50: string;
  aep20: string;
  aep10: string;
  aep5: string;
  aep2: string;
  aep1: string;
};

type IFDRegionTable = {
  key: string;
  regionId?: string;
  regionName: string;
  latitude: string;
  longitude: string;
  rows: IFDTableRow[];
};

type SnackbarState = {
  open: boolean;
  message: string;
  severity: "error" | "success" | "warning" | "info";
};

type FormErrors = Partial<Record<keyof typeof defaultFormValues, string>>;

const AEP_FIELDS = [
  "aep63",
  "aep50",
  "aep20",
  "aep10",
  "aep5",
  "aep2",
  "aep1",
] as const;

const defaultFormValues = {
  regionName: "",
  latitude: "",
  longitude: "",
};

type RegionRouteState = {
  id?: string;
  regionName?: string;
  latitude?: string;
  longitude?: string;
};

const defaultRows: IFDTableRow[] = [];

const fetchCoordinatesValidationSchema = yup.object({
  regionName: yup.string().trim().optional(),
  latitude: yup
    .string()
    .trim()
    .required("Latitude is required.")
    .test("valid-latitude", "Enter a valid latitude.", (value) => {
      const numericValue = Number(value);
      return (
        Number.isFinite(numericValue) &&
        numericValue >= -90 &&
        numericValue <= 90
      );
    }),
  longitude: yup
    .string()
    .trim()
    .required("Longitude is required.")
    .test("valid-longitude", "Enter a valid longitude.", (value) => {
      const numericValue = Number(value);
      return (
        Number.isFinite(numericValue) &&
        numericValue >= -180 &&
        numericValue <= 180
      );
    }),
});

const coordinatesValidationSchema = yup.object({
  regionName: yup.string().trim().required("Region name is required."),
  latitude: yup
    .string()
    .trim()
    .required("Latitude is required.")
    .test("valid-latitude", "Enter a valid latitude.", (value) => {
      const numericValue = Number(value);
      return (
        Number.isFinite(numericValue) &&
        numericValue >= -90 &&
        numericValue <= 90
      );
    }),
  longitude: yup
    .string()
    .trim()
    .required("Longitude is required.")
    .test("valid-longitude", "Enter a valid longitude.", (value) => {
      const numericValue = Number(value);
      return (
        Number.isFinite(numericValue) &&
        numericValue >= -180 &&
        numericValue <= 180
      );
    }),
});

const excelValidationSchema = yup.object({
  regionName: yup.string().trim().required("Region name is required."),
  latitude: yup.string().optional(),
  longitude: yup.string().optional(),
});

function parseDurationMinutes(duration: unknown) {
  const value = String(duration ?? "")
    .trim()
    .toLowerCase();
  const numericValue = Number.parseFloat(value);

  if (!Number.isFinite(numericValue) || numericValue <= 0) {
    return 0;
  }

  if (value.includes("day")) {
    return numericValue * 1440;
  }

  if (value.includes("hour") || value.includes("hr")) {
    return numericValue * 60;
  }

  return numericValue;
}

function formatDurationLabel(value: unknown) {
  const numericValue =
    typeof value === "number" ? value : parseDurationMinutes(value);

  if (!Number.isFinite(numericValue) || numericValue <= 0) {
    return String(value || "");
  }

  return `${numericValue} min`;
}

function getCellValue(row: any, keys: string[]) {
  for (const key of keys) {
    const value = row?.[key];
    if (value !== undefined && value !== null) {
      return String(value);
    }
  }

  return "";
}

function normalizeAepValueMap(source: any) {
  const normalized: Record<string, string> = {};

  if (!source || typeof source !== "object") {
    return normalized;
  }

  Object.entries(source).forEach(([rawKey, rawValue]) => {
    const cleanedKey = String(rawKey).replace(/\s/g, "");
    const numericKey = Number.parseFloat(cleanedKey.replace("%", ""));
    const normalizedValue = String(rawValue);

    normalized[cleanedKey] = normalizedValue;

    if (!Number.isFinite(numericKey)) {
      return;
    }

    const integerLikeKey = Number.isInteger(numericKey)
      ? String(numericKey)
      : String(Number.parseFloat(numericKey.toFixed(2)));

    normalized[integerLikeKey] = normalizedValue;
    normalized[`${integerLikeKey}%`] = normalizedValue;
    normalized[`${numericKey}`] = normalizedValue;
    normalized[`${numericKey}%`] = normalizedValue;
  });

  return normalized;
}

function isDurationValuesResponseRow(row: any) {
  return (
    row &&
    row.duration_minutes !== undefined &&
    ((row.values && typeof row.values === "object") ||
      (row.values_mm_per_hr && typeof row.values_mm_per_hr === "object"))
  );
}

function mapApiRowsToTableRows(data: any): IFDTableRow[] {
  const sourceRows = Array.isArray(data)
    ? data
    : (data?.parsed_sheets?.[0]?.data ??
      data?.data ??
      data?.rows ??
      data?.values ??
      data?.ifd_data ??
      []);

  if (!Array.isArray(sourceRows) || !sourceRows.length) {
    return defaultRows;
  }

  const isFlatAepList = sourceRows.every(
    (row: any) =>
      row?.duration_minutes !== undefined &&
      row?.aep_percentage !== undefined &&
      row?.intensity !== undefined,
  );

  if (isFlatAepList) {
    const groupedRows = new Map<number, IFDTableRow>();

    sourceRows.forEach((row: any) => {
      const duration = Number(row.duration_minutes);
      const aep = Number(row.aep_percentage);

      if (!groupedRows.has(duration)) {
        groupedRows.set(duration, {
          duration: formatDurationLabel(duration),
          aep63: "",
          aep50: "",
          aep20: "",
          aep10: "",
          aep5: "",
          aep2: "",
          aep1: "",
        });
      }

      const targetRow = groupedRows.get(duration);

      if (!targetRow) {
        return;
      }

      const intensity = String(row.intensity ?? "");

      if (aep === 63) targetRow.aep63 = intensity;
      if (aep === 50) targetRow.aep50 = intensity;
      if (aep === 20) targetRow.aep20 = intensity;
      if (aep === 10) targetRow.aep10 = intensity;
      if (aep === 5) targetRow.aep5 = intensity;
      if (aep === 2) targetRow.aep2 = intensity;
      if (aep === 1) targetRow.aep1 = intensity;
    });

    return Array.from(groupedRows.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([, value]) => value);
  }

  if (sourceRows.every((row: any) => isDurationValuesResponseRow(row))) {
    return sourceRows
      .slice()
      .sort(
        (a: any, b: any) =>
          Number(a.duration_minutes || 0) - Number(b.duration_minutes || 0),
      )
      .map((row: any) => {
        const valueSource = normalizeAepValueMap(
          row.values ?? row.values_mm_per_hr ?? {},
        );

        return {
          duration: formatDurationLabel(row.duration_minutes),
          aep63: getCellValue(valueSource, [
            "63",
            "63%",
            "63.0",
            "63.0%",
            "aep63",
          ]),
          aep50: getCellValue(valueSource, [
            "50",
            "50%",
            "50.0",
            "50.0%",
            "aep50",
          ]),
          aep20: getCellValue(valueSource, [
            "20",
            "20%",
            "20.0",
            "20.0%",
            "aep20",
          ]),
          aep10: getCellValue(valueSource, [
            "10",
            "10%",
            "10.0",
            "10.0%",
            "aep10",
          ]),
          aep5: getCellValue(valueSource, ["5", "5%", "5.0", "5.0%", "aep5"]),
          aep2: getCellValue(valueSource, ["2", "2%", "2.0", "2.0%", "aep2"]),
          aep1: getCellValue(valueSource, ["1", "1%", "1.0", "1.0%", "aep1"]),
        };
      });
  }

  return sourceRows.map((row: any, index: number) => {
    const values = row?.values || row;

    return {
      duration: formatDurationLabel(
        row?.duration_minutes ?? row?.duration ?? index + 1,
      ),
      aep63: getCellValue(values, ["aep63", "63%", "63", "frequent"]),
      aep50: getCellValue(values, ["aep50", "50%", "50"]),
      aep20: getCellValue(values, ["aep20", "20%", "20"]),
      aep10: getCellValue(values, ["aep10", "10%", "10"]),
      aep5: getCellValue(values, ["aep5", "5%", "5"]),
      aep2: getCellValue(values, ["aep2", "2%", "2"]),
      aep1: getCellValue(values, ["aep1", "1%", "1"]),
    };
  });
}

function mapRegionResponseToFormValues(region: any) {
  return {
    regionName: String(
      region?.region_name ||
        region?.regionName ||
        region?.name ||
        region?.sheet_name ||
        region?.tab_name ||
        "",
    ),
    latitude:
      region?.latitude !== undefined && region?.latitude !== null
        ? String(region.latitude)
        : "",
    longitude:
      region?.longitude !== undefined && region?.longitude !== null
        ? String(region.longitude)
        : "",
  };
}

function getRegionId(region: any) {
  const rawId = region?.region_id ?? region?.id ?? region?._id;

  return rawId !== undefined && rawId !== null ? String(rawId) : undefined;
}

function getParsedSheets(source: any) {
  const sheets =
    source?.parsed_sheets ??
    source?.data?.parsed_sheets ??
    source?.sheets ??
    source?.worksheets ??
    source?.tabs;

  return Array.isArray(sheets) ? sheets : [];
}

function getFetchedRegionName(source: any) {
  const candidates = [
    ...getParsedSheets(source),
    source?.data,
    source?.region,
    source,
  ];

  for (const candidate of candidates) {
    if (!candidate) {
      continue;
    }

    const region = Array.isArray(candidate) ? candidate[0] : candidate;
    const regionName = mapRegionResponseToFormValues(region).regionName.trim();

    if (regionName) {
      return regionName;
    }
  }

  return "";
}

function mapRegionToTable(
  region: any,
  index: number,
  fallback: typeof defaultFormValues,
): IFDRegionTable {
  const regionFormValues = mapRegionResponseToFormValues(region);
  const regionId = getRegionId(region);
  const regionName =
    regionFormValues.regionName || fallback.regionName || `Region ${index + 1}`;

  return {
    key: `${regionId || regionName || "region"}-${index}`,
    regionId,
    regionName,
    latitude: regionFormValues.latitude || fallback.latitude || "0",
    longitude: regionFormValues.longitude || fallback.longitude || "0",
    rows: mapApiRowsToTableRows(region),
  };
}

function mapApiResponseToRegionTables(
  source: any,
  fallback: typeof defaultFormValues,
) {
  const parsedSheets = getParsedSheets(source);
  const singleRegion =
    source?.data &&
    typeof source.data === "object" &&
    !Array.isArray(source.data)
      ? source.data
      : source;
  const regions = parsedSheets.length ? parsedSheets : [singleRegion];

  return regions
    .map((region, index) => mapRegionToTable(region, index, fallback))
    .filter((table) => table.rows.length > 0);
}

function mergeFormValues(
  primary: typeof defaultFormValues,
  fallback: typeof defaultFormValues,
) {
  return {
    regionName: primary.regionName || fallback.regionName,
    latitude: primary.latitude || fallback.latitude,
    longitude: primary.longitude || fallback.longitude,
  };
}

function getValidationSchema(sourceMode: SourceMode) {
  return sourceMode === "coordinates"
    ? coordinatesValidationSchema
    : excelValidationSchema;
}

function parsePayloadNumber(value: string) {
  const numericValue = Number(value);

  return Number.isFinite(numericValue) ? numericValue : 0;
}

function buildIfdPayload(
  table: IFDRegionTable,
  fallback: typeof defaultFormValues,
  index: number,
) {
  const latitude = Number(table.latitude || fallback.latitude);
  const longitude = Number(table.longitude || fallback.longitude);

  return {
    region_name: (
      table.regionName ||
      fallback.regionName ||
      `Region ${index + 1}`
    ).trim(),
    latitude: Number.isFinite(latitude) ? latitude : 0,
    longitude: Number.isFinite(longitude) ? longitude : 0,
    data: table.rows.map((row) => ({
      duration_minutes: parseDurationMinutes(row.duration),
      values: {
        "63": parsePayloadNumber(row.aep63),
        "50": parsePayloadNumber(row.aep50),
        "20": parsePayloadNumber(row.aep20),
        "10": parsePayloadNumber(row.aep10),
        "5": parsePayloadNumber(row.aep5),
        "2": parsePayloadNumber(row.aep2),
        "1": parsePayloadNumber(row.aep1),
      },
    })),
  };
}

function mergeActiveTableFormValues(
  tables: IFDRegionTable[],
  formValues: typeof defaultFormValues,
  activeTableIndex: number,
) {
  return tables.map((table, index) =>
    index === activeTableIndex
      ? {
          ...table,
          regionName: formValues.regionName,
          latitude: formValues.latitude,
          longitude: formValues.longitude,
        }
      : table,
  );
}

function getInitialRegionName(
  initialTables: IFDRegionTable[],
  initialFormValues: typeof defaultFormValues,
  table: IFDRegionTable,
  index: number,
) {
  return (
    initialTables.find(
      (initialTable) =>
        table.regionId && initialTable.regionId === table.regionId,
    )?.regionName ||
    initialTables[index]?.regionName ||
    initialFormValues.regionName ||
    ""
  ).trim();
}

export default function IDFRegionManagementAddAndUpdatePage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const routeState = (location.state as RegionRouteState | null) ?? null;
  const initialRouteFormValues = {
    regionName: routeState?.regionName ?? "",
    latitude: routeState?.latitude ?? "",
    longitude: routeState?.longitude ?? "",
  };

  const [sourceMode, setSourceMode] = useState<SourceMode>("coordinates");
  const [formValues, setFormValues] = useState(
    isEdit ? initialRouteFormValues : defaultFormValues,
  );
  const [tables, setTables] = useState<IFDRegionTable[]>([]);
  const [initialFormValues, setInitialFormValues] = useState(
    isEdit ? initialRouteFormValues : defaultFormValues,
  );
  const [initialTables, setInitialTables] = useState<IFDRegionTable[]>([]);
  const [activeTableIndex, setActiveTableIndex] = useState(0);
  const [selectedFileName, setSelectedFileName] = useState("");
  const [pageLoading, setPageLoading] = useState(isEdit);
  const [fetchingData, setFetchingData] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [snackbar, setSnackbar] = useState<SnackbarState>({
    open: false,
    message: "",
    severity: "info",
  });

  const pageTitle = useMemo(
    () => (isEdit ? "Edit IFD Region" : "Create IFD Region"),
    [isEdit],
  );
  const hasTableData = tables.some((table) => table.rows.length > 0);
  const activeTable = tables[activeTableIndex] ?? tables[0];

  const sourceOptions: Array<{
    value: SourceMode;
    label: string;
    icon: string;
  }> = [
    {
      value: "coordinates",
      label: "Fetch from Coordinates",
      icon: "eva:navigation-2-outline",
    },
    {
      value: "excel",
      label: "Upload from Excel",
      icon: "eva:file-text-outline",
    },
  ];

  const showSnackbar = (
    message: string,
    severity: SnackbarState["severity"] = "error",
  ) => {
    setSnackbar({ open: true, message, severity });
  };

  const isValidNumberInput = /^-?\d*\.?\d*$/;

  const syncActiveTableValue = (
    field: keyof typeof defaultFormValues,
    value: string,
  ) => {
    setTables((prev) =>
      prev.map((table, index) =>
        index === activeTableIndex ? { ...table, [field]: value } : table,
      ),
    );
  };

  const updateFormValue = (
    field: keyof typeof defaultFormValues,
    value: string,
  ) => {
    if (field === "latitude" || field === "longitude") {
      // ✅ Allow only valid typing pattern
      if (!isValidNumberInput.test(value)) return;

      // ✅ Allow just "-" while typing
      if (value === "-" || value === "." || value === "-.") {
        setFormValues((prev) => ({
          ...prev,
          [field]: value,
        }));
        return;
      }

      // ✅ Final validation
      if (value !== "") {
        const num = Number(value);

        if (!Number.isFinite(num)) return;

        // Range check
        if (field === "latitude" && (num < -90 || num > 90)) return;
        if (field === "longitude" && (num < -180 || num > 180)) return;
      }
    }

    setFormValues((prev) => ({
      ...prev,
      [field]: value,
    }));
    syncActiveTableValue(field, value);

    setFormErrors((prev) => ({
      ...prev,
      [field]: undefined,
    }));
  };

  const validateForm = async (mode: SourceMode) => {
    try {
      await getValidationSchema(mode).validate(formValues, {
        abortEarly: false,
      });
      setFormErrors({});
      return true;
    } catch (error) {
      if (error instanceof yup.ValidationError) {
        const nextErrors: FormErrors = {};
        error.inner.forEach((issue) => {
          if (!issue.path) {
            return;
          }

          const fieldName = issue.path as keyof typeof defaultFormValues;
          if (!nextErrors[fieldName]) {
            nextErrors[fieldName] = issue.message;
          }
        });
        setFormErrors(nextErrors);
      }

      return false;
    }
  };

  const validateCoordinateFetch = async () => {
    try {
      await fetchCoordinatesValidationSchema.validate(formValues, {
        abortEarly: false,
      });
      setFormErrors((prev) => ({
        ...prev,
        latitude: undefined,
        longitude: undefined,
      }));
      return true;
    } catch (error) {
      if (error instanceof yup.ValidationError) {
        const nextErrors: FormErrors = {};
        error.inner.forEach((issue) => {
          if (!issue.path) {
            return;
          }

          const fieldName = issue.path as keyof typeof defaultFormValues;
          if (!nextErrors[fieldName]) {
            nextErrors[fieldName] = issue.message;
          }
        });

        setFormErrors((prev) => ({
          ...prev,
          latitude: nextErrors.latitude,
          longitude: nextErrors.longitude,
        }));
      }

      return false;
    }
  };

  useEffect(() => {
    if (!isEdit || !routeState) {
      return;
    }

    setFormValues((prev) => ({
      regionName: prev.regionName || routeState.regionName || "",
      latitude: prev.latitude || routeState.latitude || "",
      longitude: prev.longitude || routeState.longitude || "",
    }));
    setInitialFormValues((prev) => ({
      regionName: prev.regionName || routeState.regionName || "",
      latitude: prev.latitude || routeState.latitude || "",
      longitude: prev.longitude || routeState.longitude || "",
    }));
  }, [isEdit, routeState]);

  useEffect(() => {
    if (!isEdit || !id) {
      return;
    }

    const loadRegion = async () => {
      setPageLoading(true);

      try {
        const response = await getIfdRegion(id);
        const region = response?.data ?? response;
        const nextFormValues = mergeFormValues(
          mapRegionResponseToFormValues(region),
          initialRouteFormValues,
        );
        const nextTables = mapApiResponseToRegionTables(region, nextFormValues);

        setFormValues(nextFormValues);
        setInitialFormValues(nextFormValues);
        setTables(nextTables);
        setInitialTables(nextTables);
        setActiveTableIndex(0);
      } catch (error) {
        showSnackbar(getApiErrorMessage(error, "Unable to load IFD region."));
      } finally {
        setPageLoading(false);
      }
    };

    void loadRegion();
  }, [id, isEdit]);

  const handleActiveTableChange = (_event: SyntheticEvent, value: number) => {
    const nextTable = tables[value];

    setActiveTableIndex(value);

    if (!nextTable) {
      return;
    }

    setFormValues((prev) => ({
      ...prev,
      regionName: nextTable.regionName || prev.regionName,
      latitude: nextTable.latitude || prev.latitude,
      longitude: nextTable.longitude || prev.longitude,
    }));
  };

  const handleRowChange = (
    tableIndex: number,
    rowIndex: number,
    field: keyof IFDTableRow,
    value: string,
  ) => {
    setTables((prev) =>
      prev.map((table, index) =>
        index === tableIndex
          ? {
              ...table,
              rows: table.rows.map((row, nextRowIndex) =>
                nextRowIndex === rowIndex ? { ...row, [field]: value } : row,
              ),
            }
          : table,
      ),
    );
  };

  const handleReset = () => {
    setFormValues(initialFormValues);
    setTables(initialTables);
    setActiveTableIndex(0);
    setSelectedFileName("");
    setFormErrors({});
  };

  const handleFetchFromCoordinates = async () => {
    const isValid = await validateCoordinateFetch();

    if (!isValid) {
      showSnackbar("Please correct the highlighted fields first.");
      return;
    }

    const latitude = Number(formValues.latitude);
    const longitude = Number(formValues.longitude);

    setFetchingData(true);

    try {
      const response = await getIfdData({
        lat: String(latitude),
        lon: String(longitude),
      });
      const fetchedRegionName = getFetchedRegionName(response);
      const nextRegionName =
        fetchedRegionName || formValues.regionName || "Fetched IFD Region";
      const nextFormValues = {
        ...formValues,
        regionName: fetchedRegionName || formValues.regionName,
      };
      const nextRows = mapApiRowsToTableRows(response);
      const nextTable: IFDRegionTable = {
        key: "coordinates-0",
        regionId: id,
        regionName: nextRegionName,
        latitude: nextFormValues.latitude,
        longitude: nextFormValues.longitude,
        rows: nextRows,
      };

      setFormValues(nextFormValues);
      setTables([nextTable]);

      if (!isEdit) {
        setInitialFormValues(nextFormValues);
        setInitialTables([nextTable]);
      }

      setActiveTableIndex(0);
      setFormErrors((prev) => ({
        ...prev,
        regionName: fetchedRegionName ? undefined : prev.regionName,
      }));
      showSnackbar("IFD data loaded from coordinates.", "success");
    } catch (error) {
      showSnackbar(
        getApiErrorMessage(
          error,
          "Unable to fetch IFD data for these coordinates.",
        ),
      );
    } finally {
      setFetchingData(false);
    }
  };

  const handleExcelFileChange = async (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    setSelectedFileName(file.name);
    setFetchingData(true);

    try {
      const response = await uploadIfdExcel(formData);
      const nextTables = mapApiResponseToRegionTables(response, {
        ...formValues,
        latitude: formValues.latitude || "0",
        longitude: formValues.longitude || "0",
      });
      const firstTable = nextTables[0];

      if (!firstTable) {
        showSnackbar("No IFD data was found in the uploaded Excel file.");
        return;
      }

      const nextFormValues = {
        ...formValues,
        regionName: firstTable.regionName || formValues.regionName,
        latitude: firstTable.latitude || "0",
        longitude: firstTable.longitude || "0",
      };

      setSelectedFileName(
        nextTables.length > 1
          ? `${file.name} (${nextTables.length} sheets)`
          : file.name,
      );
      setFormValues(nextFormValues);
      setInitialFormValues(nextFormValues);
      setTables(nextTables);
      setInitialTables(nextTables);
      setActiveTableIndex(0);
      showSnackbar(
        `${nextTables.length} Excel sheet${
          nextTables.length === 1 ? "" : "s"
        } uploaded successfully.`,
        "success",
      );
    } catch (error) {
      showSnackbar(getApiErrorMessage(error, "Unable to upload Excel file."));
    } finally {
      if (event.target) {
        event.target.value = "";
      }
      setFetchingData(false);
    }
  };

  const handleSave = async () => {
    const isValid = await validateForm(sourceMode);

    if (!isValid) {
      showSnackbar("Please correct the highlighted fields before saving.");
      return;
    }

    const nextTables = mergeActiveTableFormValues(
      tables,
      formValues,
      activeTableIndex,
    );
    const saveTables = nextTables.filter((table) => table.rows.length > 0);

    if (!saveTables.length) {
      showSnackbar("Please load IFD table data before saving.");
      return;
    }

    const payloads = saveTables.map((table, index) =>
      buildIfdPayload(table, formValues, index),
    );
    const invalidPayloadIndex = payloads.findIndex(
      (payload) => !payload.region_name,
    );

    if (invalidPayloadIndex >= 0) {
      setActiveTableIndex(invalidPayloadIndex);
      showSnackbar("Please enter a region name for every table.");
      return;
    }

    setSaving(true);

    try {
      for (const [index, payload] of payloads.entries()) {
        const table = saveTables[index];

        if (isEdit && id && index === 0) {
          await updateIfdRegion(id, payload);

          if (
            payload.region_name !==
            getInitialRegionName(initialTables, initialFormValues, table, index)
          ) {
            await renameIfdRegion(id, { new_name: payload.region_name });
          }
          continue;
        }

        if (isEdit && table.regionId) {
          await updateIfdRegion(table.regionId, payload);

          if (
            payload.region_name !==
            getInitialRegionName(initialTables, initialFormValues, table, index)
          ) {
            await renameIfdRegion(table.regionId, {
              new_name: payload.region_name,
            });
          }
          continue;
        }

        await createIfdRegion(payload);
      }

      setInitialFormValues(formValues);
      setTables(nextTables);
      setInitialTables(nextTables);
      showSnackbar(
        payloads.length === 1
          ? `IFD region ${isEdit ? "updated" : "created"} successfully.`
          : `${payloads.length} IFD regions saved successfully.`,
        "success",
      );
      setTimeout(() => {
        navigate(paths.dashboard.management.idfRegion.root);
      }, 300);
    } catch (error) {
      showSnackbar(getApiErrorMessage(error, "Unable to save IFD region."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Stack spacing={3} sx={{ p: { xs: 2, md: 3 } }}>
      <CustomBreadcrumbs
        heading={pageTitle}
        links={[
          { name: "Dashboard", href: paths.dashboard.root },
          { name: "Management", href: paths.dashboard.management.root },
          {
            name: "IFD Regions",
            href: paths.dashboard.management.idfRegion.root,
          },
          { name: isEdit ? "Edit" : "Create" },
        ]}
      />

      <Button
        variant="text"
        startIcon={<Icon icon="eva:arrow-back-outline" width={18} />}
        onClick={() => navigate(paths.dashboard.management.idfRegion.root)}
        sx={{ alignSelf: "flex-start", mt: -1 }}
      >
        Back to list
      </Button>

      {pageLoading ? (
        <Card sx={{ borderRadius: 3, p: 6 }}>
          <Stack direction="row" justifyContent="center">
            <CircularProgress size={32} />
          </Stack>
        </Card>
      ) : (
        <>
          <Card sx={{ borderRadius: 3, p: 3 }}>
            <Stack spacing={3}>
              {/* 🔹 TOP ROW (50 / 50) */}
              <Stack
                direction={{ xs: "column", md: "row" }}
                spacing={2}
                alignItems={{ md: "center" }}
              >
                {/* Left: Region Name */}
                <Box flex={1}>
                  <TextField
                    label="Region Name"
                    value={formValues.regionName}
                    onChange={(e) =>
                      updateFormValue("regionName", e.target.value)
                    }
                    error={!!formErrors.regionName}
                    helperText={formErrors.regionName}
                    fullWidth
                  />
                </Box>

                {/* Right: Buttons (same height as TextField) */}
                <Box flex={1}>
                  <Stack
                    direction="row"
                    spacing={1}
                    alignItems="center"
                    justifyContent="space-between" // 👈 adds space between buttons
                    sx={{ height: "56px" }}
                  >
                    {sourceOptions.map((option) => {
                      const selected = sourceMode === option.value;

                      return (
                        <Button
                          key={option.value}
                          variant={selected ? "contained" : "outlined"}
                          onClick={() => setSourceMode(option.value)}
                          startIcon={<Icon icon={option.icon} />}
                          sx={{
                            textTransform: "none",
                            whiteSpace: "nowrap",
                            height: "100%",
                            flex: 1, // 👈 each button takes equal width
                          }}
                        >
                          {option.label}
                        </Button>
                      );
                    })}
                  </Stack>
                </Box>
              </Stack>

              {/* 🔥 FULL WIDTH Dynamic Fields */}
              {sourceMode === "coordinates" ? (
                <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
                  <TextField
                    label="Latitude"
                    value={formValues.latitude}
                    onChange={(e) =>
                      updateFormValue("latitude", e.target.value)
                    }
                    error={!!formErrors.latitude}
                    helperText={formErrors.latitude}
                    fullWidth
                  />
                  <TextField
                    label="Longitude"
                    value={formValues.longitude}
                    onChange={(e) =>
                      updateFormValue("longitude", e.target.value)
                    }
                    error={!!formErrors.longitude}
                    helperText={formErrors.longitude}
                    fullWidth
                  />
                </Stack>
              ) : (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    hidden
                    onChange={(e) => {
                      void handleExcelFileChange(e);
                    }}
                  />

                  {/* Excel Upload Field (with label like legend) */}
                  <TextField
                    label="Upload Excel File"
                    value={selectedFileName}
                    fullWidth
                    helperText="Upload an Excel/CSV file to import IFD data."
                    InputProps={{
                      readOnly: true,
                      startAdornment: (
                        <InputAdornment position="start">
                          <Icon icon="eva:attach-2-outline" width={18} />
                        </InputAdornment>
                      ),
                    }}
                    onClick={() => fileInputRef.current?.click()}
                  />
                </>
              )}

              {/* 🔹 Status Box */}
              <Box
                sx={{
                  p: 2,
                  borderRadius: 2,
                  bgcolor: "rgba(11, 92, 255, 0.04)",
                }}
              >
                <Typography variant="body2">
                  {sourceMode === "coordinates"
                    ? `Using coordinates: ${formValues.latitude || "-"}, ${formValues.longitude || "-"}`
                    : selectedFileName || "No file selected"}
                </Typography>
              </Box>

              {/* 🔹 Action Button */}
              <Button
                fullWidth
                variant="contained"
                size="large"
                startIcon={
                  fetchingData ? (
                    <CircularProgress size={18} color="inherit" />
                  ) : (
                    <Icon
                      icon={
                        sourceMode === "coordinates"
                          ? "eva:download-outline"
                          : "eva:cloud-upload-outline"
                      }
                      width={18}
                    />
                  )
                }
                disabled={fetchingData}
                onClick={() => {
                  if (sourceMode === "coordinates") {
                    void handleFetchFromCoordinates();
                  } else {
                    fileInputRef.current?.click();
                  }
                }}
              >
                {sourceMode === "coordinates"
                  ? "Fetch IFD Data"
                  : "Upload IFD File"}
              </Button>
            </Stack>
          </Card>

          {hasTableData && activeTable && (
            <Card sx={{ borderRadius: 3, overflow: "hidden" }}>
              <Stack
                direction={{ xs: "column", md: "row" }}
                justifyContent="space-between"
                alignItems={{ xs: "flex-start", md: "center" }}
                spacing={2}
                sx={{ px: 3, py: 2.5 }}
              >
                <Stack spacing={0.5}>
                  <Typography variant="h5">IFD Data Table</Typography>
                  <Typography variant="subtitle2" color="primary.main">
                    {activeTable.regionName}
                  </Typography>
                </Stack>

                {tables.length > 1 && (
                  <Typography variant="body2" color="text.secondary">
                    {tables.length} regions loaded
                  </Typography>
                )}
              </Stack>

              <Divider />

              {tables.length > 1 && (
                <>
                  <Box sx={{ px: 2 }}>
                    <Tabs
                      value={activeTableIndex}
                      onChange={handleActiveTableChange}
                      variant="scrollable"
                      scrollButtons="auto"
                    >
                      {tables.map((table, index) => (
                        <Tab
                          key={table.key}
                          value={index}
                          label={table.regionName || `Region ${index + 1}`}
                        />
                      ))}
                    </Tabs>
                  </Box>
                  <Divider />
                </>
              )}

              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>DURATION (MIN)</TableCell>
                      <TableCell>63%</TableCell>
                      <TableCell>50%</TableCell>
                      <TableCell>20%</TableCell>
                      <TableCell>10%</TableCell>
                      <TableCell>5%</TableCell>
                      <TableCell>2%</TableCell>
                      <TableCell>1%</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {activeTable.rows.map((row, index) => (
                      <TableRow key={`${row.duration}-${index}`} hover>
                        <TableCell sx={{ fontWeight: 600 }}>
                          {row.duration}
                        </TableCell>
                        {AEP_FIELDS.map((field) => (
                          <TableCell key={field}>
                            <TextField
                              variant="standard"
                              value={row[field]}
                              onChange={(event) =>
                                handleRowChange(
                                  activeTableIndex,
                                  index,
                                  field,
                                  event.target.value,
                                )
                              }
                              InputProps={{ disableUnderline: true }}
                              sx={{ minWidth: 72 }}
                            />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>

              <Divider />

              <Stack
                direction="row"
                spacing={1.5}
                justifyContent="flex-end"
                sx={{ px: 3, py: 2.5 }}
              >
                <Button variant="outlined" onClick={handleReset}>
                  Reset Changes
                </Button>
                <Button
                  variant="contained"
                  onClick={() => {
                    void handleSave();
                  }}
                  disabled={saving}
                  startIcon={
                    saving ? (
                      <CircularProgress size={18} color="inherit" />
                    ) : undefined
                  }
                >
                  {isEdit ? "Update IFD Data" : "Save IFD Data"}
                </Button>
              </Stack>
            </Card>
          )}
        </>
      )}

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
    </Stack>
  );
}
