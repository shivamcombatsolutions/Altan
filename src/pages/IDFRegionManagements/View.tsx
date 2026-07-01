import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  CircularProgress,
  Divider,
  Snackbar,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { Icon } from "@iconify/react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import CustomBreadcrumbs from "../../components/custom-breadcrumbs/custom-breadcrumbs";
import { getIfdRegion } from "../../api/ifd";
import { getApiErrorMessage } from "../../utils/api-error";
import { paths } from "../../routes/paths";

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

type SnackbarState = {
  open: boolean;
  message: string;
  severity: "error" | "success" | "warning" | "info";
};

type RegionRouteState = {
  id?: string;
  regionName?: string;
  latitude?: string;
  longitude?: string;
};

const defaultRows: IFDTableRow[] = [];

function formatDurationLabel(value: unknown) {
  const rawValue = String(value ?? "")
    .trim()
    .toLowerCase();
  const numericValue = Number.parseFloat(rawValue);

  if (!Number.isFinite(numericValue) || numericValue <= 0) {
    return String(value || "");
  }

  if (rawValue.includes("day")) {
    return `${numericValue * 1440} min`;
  }

  if (rawValue.includes("hour") || rawValue.includes("hr")) {
    return `${numericValue * 60} min`;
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

  return defaultRows;
}

function mapRegionResponseToSummary(
  region: any,
  fallback: RegionRouteState | null,
) {
  return {
    id: String(region?.region_id || region?.id || fallback?.id || ""),
    name: String(
      region?.region_name ||
        region?.name ||
        fallback?.regionName ||
        "IFD Region",
    ),
    latitude:
      region?.latitude !== undefined && region?.latitude !== null
        ? String(region.latitude)
        : fallback?.latitude || "-",
    longitude:
      region?.longitude !== undefined && region?.longitude !== null
        ? String(region.longitude)
        : fallback?.longitude || "-",
    updatedAt: String(
      region?.updated_at ||
        region?.modified_at ||
        region?.last_updated ||
        "Recently updated",
    ),
    enabled: region?.is_active !== undefined ? Boolean(region.is_active) : true,
  };
}

function SummaryCard({
  icon,
  label,
  value,
  soft = false,
}: {
  icon: string;
  label: string;
  value: string;
  soft?: boolean;
}) {
  return (
    <Box
      sx={{
        p: 2.5,
        borderRadius: 2.5,
        border: "1px solid",
        borderColor: soft ? "rgba(11, 92, 255, 0.08)" : "divider",
        bgcolor: soft ? "rgba(11, 92, 255, 0.05)" : "background.paper",
        minWidth: 0,
      }}
    >
      <Stack direction="row" spacing={1.5} alignItems="center">
        <Box
          sx={{
            width: 36,
            height: 36,
            borderRadius: 2,
            display: "grid",
            placeItems: "center",
            bgcolor: "rgba(11, 92, 255, 0.08)",
            color: "primary.main",
          }}
        >
          <Icon icon={icon} width={18} />
        </Box>
        <Box>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ textTransform: "uppercase" }}
          >
            {label}
          </Typography>
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
            {value}
          </Typography>
        </Box>
      </Stack>
    </Box>
  );
}

export default function IDFRegionManagementViewPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { id = "" } = useParams();
  const routeState = (location.state as RegionRouteState | null) ?? null;

  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<IFDTableRow[]>(defaultRows);
  const [snackbar, setSnackbar] = useState<SnackbarState>({
    open: false,
    message: "",
    severity: "info",
  });
  const [regionSummary, setRegionSummary] = useState(() =>
    mapRegionResponseToSummary({}, routeState),
  );

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }

    const loadRegion = async () => {
      setLoading(true);

      try {
        const response = await getIfdRegion(id);
        const region = response?.data ?? response;
        setRegionSummary(mapRegionResponseToSummary(region, routeState));
        setRows(mapApiRowsToTableRows(region));
      } catch (error) {
        setSnackbar({
          open: true,
          message: getApiErrorMessage(error, "Unable to load IFD region."),
          severity: "error",
        });
      } finally {
        setLoading(false);
      }
    };

    void loadRegion();
  }, [id, routeState]);

  const region = useMemo(() => regionSummary, [regionSummary]);

  return (
    <Stack spacing={3} sx={{ p: { xs: 2, md: 3 } }}>
      <CustomBreadcrumbs
        heading="View IFD Region"
        links={[
          { name: "Dashboard", href: paths.dashboard.root },
          { name: "Management", href: paths.dashboard.management.root },
          { name: "Regions", href: paths.dashboard.management.idfRegion.root },
          { name: region.name },
        ]}
        action={
          <Button
            variant="contained"
            startIcon={<Icon icon="eva:edit-outline" width={18} />}
            onClick={() =>
              navigate(
                `${paths.dashboard.management.idfRegion.root}/${region.id}/edit`,
                {
                  state: {
                    id: region.id,
                    regionName: region.name,
                    latitude: region.latitude,
                    longitude: region.longitude,
                  },
                },
              )
            }
          >
            Edit Region
          </Button>
        }
      />

      <Card sx={{ borderRadius: 3, p: 3 }}>
        <Stack
          direction={{ xs: "column", lg: "row" }}
          justifyContent="space-between"
          spacing={3}
        >
          <Box>
            <Stack
              direction="row"
              spacing={1.5}
              alignItems="center"
              sx={{ mb: 1 }}
            >
              <Typography variant="h4">{region.name}</Typography>
            </Stack>
            <Typography variant="body1" color="text.secondary">
              IFD region details
            </Typography>
          </Box>

          <Stack
            direction={{ xs: "column", md: "row" }}
            spacing={2}
            flexWrap="wrap"
            useFlexGap
          >
            <SummaryCard
              icon="eva:pin-outline"
              label="Latitude      Longitude"
              value={`${region.latitude}     ${region.longitude}`}
              soft
            />
            <SummaryCard
              icon="eva:calendar-outline"
              label="Last Update"
              value={region.updatedAt}
            />
          </Stack>
        </Stack>
      </Card>

      <Card sx={{ borderRadius: 3, overflow: "hidden" }}>
        <Stack
          direction={{ xs: "column", md: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "flex-start", md: "center" }}
          spacing={2}
          sx={{ px: 3, py: 2.5 }}
        >
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Icon icon="eva:grid-outline" width={22} />
            <Typography variant="h6">
              Intensity-Frequency-Duration (IFD) Values
            </Typography>
          </Stack>
          <Typography variant="body2" color="text.secondary">
            Values represent rainfall intensity in mm/h
          </Typography>
        </Stack>

        <Divider />

        {loading ? (
          <Stack direction="row" justifyContent="center" sx={{ py: 8 }}>
            <CircularProgress size={32} />
          </Stack>
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Duration (min)</TableCell>
                  <TableCell sx={{ color: "primary.main", fontWeight: 700 }}>
                    63% AEP
                  </TableCell>
                  <TableCell>50%</TableCell>
                  <TableCell>20%</TableCell>
                  <TableCell>10%</TableCell>
                  <TableCell>5%</TableCell>
                  <TableCell>2%</TableCell>
                  <TableCell>1% AEP</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.duration} hover>
                    <TableCell sx={{ fontWeight: 600 }}>
                      {row.duration}
                    </TableCell>
                    <TableCell>{row.aep63}</TableCell>
                    <TableCell>{row.aep50}</TableCell>
                    <TableCell>{row.aep20}</TableCell>
                    <TableCell>{row.aep10}</TableCell>
                    <TableCell>{row.aep5}</TableCell>
                    <TableCell>{row.aep2}</TableCell>
                    <TableCell>{row.aep1}</TableCell>
                  </TableRow>
                ))}
                {!rows.length && (
                  <TableRow>
                    <TableCell colSpan={8}>
                      <Stack alignItems="center" spacing={1} sx={{ py: 6 }}>
                        <Icon icon="eva:file-outline" width={24} />
                        <Typography variant="subtitle2">
                          No IFD data available
                        </Typography>
                      </Stack>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>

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
