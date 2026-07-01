import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  InputAdornment,
  Snackbar,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { Icon } from "@iconify/react";
import { useLocation, useNavigate } from "react-router-dom";
import { deleteIfdRegion, getIfdRegions } from "../../api/ifd";
import { getApiErrorMessage } from "../../utils/api-error";
import { paths } from "../../routes/paths";
import { LoadingButton } from "@mui/lab";
import { Edit2, Trash2 } from "lucide-react";

type RegionRow = {
  id: string;
  regionName: string;
  latitude: string;
  longitude: string;
  status: "Enabled" | "Draft" | "Disabled";
};

type RegionRouteState = {
  id: string;
  regionName: string;
  latitude: string;
  longitude: string;
};

type RegionColumnId = "regionName" | "latitude" | "longitude";

type SnackbarState = {
  open: boolean;
  message: string;
  severity: "error" | "success" | "warning" | "info";
};

type RegionListRouteState = {
  resetIfdRegionPage?: number;
};

function toNumericString(value: unknown) {
  if (typeof value === "number") return String(value);
  if (typeof value === "string") return value;
  return "-";
}

function mapRegionRow(region: any): RegionRow {
  const rawStatus = region?.status || region?.state || region?.is_active;
  let status: RegionRow["status"] = "Enabled";
  if (rawStatus === false || rawStatus === "disabled" || rawStatus === "Disabled") {
    status = "Disabled";
  } else if (rawStatus === "draft" || rawStatus === "Draft") {
    status = "Draft";
  }
  return {
    id: String(region?.region_id || region?.id || region?._id || ""),
    regionName: region?.region_name || region?.name || "Unnamed Region",
    latitude: toNumericString(region?.latitude),
    longitude: toNumericString(region?.longitude),
    status,
  };
}

function toRegionRouteState(row: RegionRow): RegionRouteState {
  return { id: row.id, regionName: row.regionName, latitude: row.latitude, longitude: row.longitude };
}

const TABLE_COLUMNS: { id: RegionColumnId; label: string }[] = [
  { id: "regionName", label: "Location" },
  { id: "latitude",   label: "Latitude" },
  { id: "longitude",  label: "Longitude" },
];

const ROWS_PER_PAGE = 10;

export default function IDFRegionManagementListPage() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const routeState = (location.state as RegionListRouteState | null) ?? null;

  const [search,      setSearch]      = useState("");
  const [page,        setPage]        = useState(0);
  const [orderBy,     setOrderBy]     = useState<RegionColumnId>("regionName");
  const [order,       setOrder]       = useState<"asc" | "desc">("asc");
  const [rows,        setRows]        = useState<RegionRow[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [deletingId,  setDeletingId]  = useState<string | null>(null);
  const [regionToDelete, setRegionToDelete] = useState<RegionRow | null>(null);
  const [snackbar,    setSnackbar]    = useState<SnackbarState>({ open: false, message: "", severity: "info" });

  const showSnackbar = (message: string, severity: SnackbarState["severity"] = "error") =>
    setSnackbar({ open: true, message, severity });

  useEffect(() => { setPage(0); }, [location.key, routeState?.resetIfdRegionPage]);

  useEffect(() => {
    const loadRegions = async () => {
      setLoading(true);
      try {
        const response = await getIfdRegions();
        const items = Array.isArray(response)
          ? response
          : (response?.regions ?? response?.data ?? response?.results ?? []);
        setRows(items.map(mapRegionRow).filter((item: any) => item.id));
      } catch (error) {
        showSnackbar(getApiErrorMessage(error, "Unable to load IFD regions."));
      } finally {
        setLoading(false);
      }
    };
    void loadRegions();
  }, []);

  const filteredRows = useMemo(() =>
    rows.filter((row) =>
      !search ||
      row.regionName.toLowerCase().includes(search.toLowerCase()) ||
      row.latitude.includes(search) ||
      row.longitude.includes(search)
    ), [rows, search]);

  const sortedRows = useMemo(() => {
    return [...filteredRows].sort((a, b) => {
      const aV = a[orderBy], bV = b[orderBy];
      if (orderBy === "regionName") {
        const r = aV.localeCompare(bV);
        return order === "asc" ? r : -r;
      }
      const aN = Number(aV.replace(/[^0-9.-]/g, "")), bN = Number(bV.replace(/[^0-9.-]/g, ""));
      const r = Number.isFinite(aN) && Number.isFinite(bN) ? aN - bN : aV.localeCompare(bV);
      return order === "asc" ? r : -r;
    });
  }, [filteredRows, order, orderBy]);

  const totalCount  = sortedRows.length;
  const totalPages  = Math.max(1, Math.ceil(totalCount / ROWS_PER_PAGE));
  const safePage    = Math.min(page, totalPages - 1);
  const paginatedRows = sortedRows.slice(safePage * ROWS_PER_PAGE, safePage * ROWS_PER_PAGE + ROWS_PER_PAGE);

  const handleSort = (col: RegionColumnId) => {
    if (orderBy === col) { setOrder((p) => (p === "asc" ? "desc" : "asc")); return; }
    setOrderBy(col); setOrder("asc");
  };

  const handleEdit = (row: RegionRow) =>
    navigate(`${paths.dashboard.management.idfRegion.root}/${row.id}/edit`, { state: toRegionRouteState(row) });

  const handleConfirmDelete = async () => {
    if (!regionToDelete) return;
    setDeletingId(regionToDelete.id);
    try {
      await deleteIfdRegion(regionToDelete.id);
      setRows((prev) => prev.filter((r) => r.id !== regionToDelete.id));
      showSnackbar("IFD region deleted successfully.", "success");
      setRegionToDelete(null);
    } catch (error) {
      showSnackbar(getApiErrorMessage(error, "Unable to delete IFD region."));
    } finally {
      setDeletingId(null);
    }
  };

  const statusColor = (s: RegionRow["status"]) =>
    s === "Enabled" ? { bgcolor: "#ecfdf5", color: "#15803d" }
    : s === "Disabled" ? { bgcolor: "#fef2f2", color: "#b91c1c" }
    : { bgcolor: "#fefce8", color: "#b45309" };

  return (
    <Stack spacing={2.5}>

      {/* ── Page heading ── */}
      <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ sm: "flex-start" }}
        justifyContent="space-between" gap={2}>
        <Box>
          <Typography variant="h5" fontWeight={700} mb={0.5}>Rainfall Master View</Typography>
          <Typography variant="body2" color="text.secondary">
            Authoritative rainfall intensity database management.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5} alignItems="center" flexShrink={0}>
          <Button
            variant="outlined"
            color="inherit"
            startIcon={<Icon icon="eva:download-outline" width={18} />}
            sx={{ fontWeight: 600, fontSize: "0.8rem" }}
          >
            Import
          </Button>
          <Button
            variant="contained"
            color="primary"
            startIcon={<Icon icon="eva:plus-circle-outline" width={18} />}
            onClick={() => navigate(`${paths.dashboard.management.idfRegion.root}/new`)}
            sx={{ fontWeight: 600, fontSize: "0.8rem" }}
          >
            Add Rainfall Data
          </Button>
        </Stack>
      </Stack>

      {/* ── Main card ── */}
      <Card sx={{ borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
        <CardContent sx={{ p: 0 }}>

          {/* Card header row */}
          <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ sm: "center" }}
            justifyContent="space-between" gap={2} sx={{ px: 3, pt: 2.5, pb: 2 }}>
            <Box display="flex" alignItems="center" gap={1.5}>
              <Box sx={{ width: 32, height: 32, borderRadius: "50%", bgcolor: "#eff6ff",
                display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Icon icon="mdi:water-outline" width={18} color="#1a47b8" />
              </Box>
              <Typography variant="caption" fontWeight={700} color="text.secondary"
                sx={{ textTransform: "uppercase", letterSpacing: "0.08em", fontSize: "0.7rem" }}>
                Intensity Records
              </Typography>
            </Box>
            <TextField
              placeholder="Search regions..."
              value={search}
              size="small"
              onChange={(e) => { setSearch(e.target.value); setPage(0); }}
              sx={{ width: { xs: "100%", sm: 260 } }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Icon icon="eva:search-outline" width={16} color="#9ca3af" />
                  </InputAdornment>
                ),
              }}
            />
          </Stack>

          {/* Table */}
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow sx={{ bgcolor: "background.default" }}>
                  {TABLE_COLUMNS.map((col) => (
                    <TableCell
                      key={col.id}
                      onClick={() => handleSort(col.id)}
                      sx={{
                        cursor: "pointer", userSelect: "none",
                        fontWeight: 700, fontSize: "0.7rem", letterSpacing: "0.06em",
                        textTransform: "uppercase", color: "text.secondary",
                        borderBottom: "1px solid", borderColor: "divider", py: 1.5,
                      }}
                    >
                      <Box display="flex" alignItems="center" gap={0.5}>
                        {col.label}
                        <Icon
                          icon={orderBy === col.id
                            ? order === "asc" ? "mdi:arrow-up" : "mdi:arrow-down"
                            : "mdi:unfold-more-horizontal"}
                          width={14}
                          color={orderBy === col.id ? "#1a47b8" : "#ccc"}
                        />
                      </Box>
                    </TableCell>
                  ))}
                  <TableCell align="right" sx={{
                    fontWeight: 700, fontSize: "0.7rem", letterSpacing: "0.06em",
                    textTransform: "uppercase", color: "text.secondary",
                    borderBottom: "1px solid", borderColor: "divider", py: 1.5,
                  }}>
                    Actions
                  </TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={4} sx={{ py: 8, textAlign: "center" }}>
                      <CircularProgress size={28} />
                    </TableCell>
                  </TableRow>
                ) : paginatedRows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4}>
                      <Stack alignItems="center" spacing={1} sx={{ py: 6 }}>
                        <Icon icon="eva:file-outline" width={28} color="#ccc" />
                        <Typography variant="subtitle2" color="text.secondary">No IFD regions found</Typography>
                        <Typography variant="body2" color="text.disabled">
                          Try changing the search or add a new region.
                        </Typography>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedRows.map((row) => (
                    <TableRow key={row.id} hover sx={{ "&:last-child td": { borderBottom: 0 } }}>
                      {/* Location */}
                      <TableCell sx={{ py: 1.75 }}>
                        <Stack direction="row" spacing={1.5} alignItems="center">
                          <Box sx={{ width: 32, height: 32, borderRadius: 1.5, flexShrink: 0,
                            bgcolor: "rgba(26,71,184,0.06)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                            <Icon icon="eva:pin-outline" width={16} color="#1a47b8" />
                          </Box>
                          <Box>
                            <Typography variant="subtitle2" fontWeight={700}>{row.regionName}</Typography>
                            <Chip label={row.status} size="small"
                              sx={{ height: 18, fontSize: "0.65rem", fontWeight: 700, borderRadius: 0.75,
                                mt: 0.25, ...statusColor(row.status) }} />
                          </Box>
                        </Stack>
                      </TableCell>

                      {/* Latitude */}
                      <TableCell sx={{ py: 1.75 }}>
                        <Typography variant="body2" color="text.secondary">{row.latitude}</Typography>
                      </TableCell>

                      {/* Longitude */}
                      <TableCell sx={{ py: 1.75 }}>
                        <Typography variant="body2" color="text.secondary">{row.longitude}</Typography>
                      </TableCell>

                      {/* Actions — direct icon buttons like Figma */}
                      <TableCell align="right" sx={{ py: 1.75 }}>
                        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                          <Tooltip title="Edit">
                            <IconButton size="small" onClick={() => handleEdit(row)}
                              sx={{ color: "text.secondary", "&:hover": { color: "primary.main", bgcolor: "action.hover" } }}>
                              <Edit2 size={15} />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Delete">
                            <IconButton size="small" onClick={() => setRegionToDelete(row)}
                              sx={{ color: "text.secondary", "&:hover": { color: "error.main", bgcolor: "error.lighter" } }}>
                              <Trash2 size={15} />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>

          {/* Figma-style pagination footer */}
          {!loading && totalCount > 0 && (
            <Stack direction={{ xs: "column", sm: "row" }} alignItems="center"
              justifyContent="space-between" sx={{ px: 3, py: 2, borderTop: "1px solid", borderColor: "divider" }}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}
                sx={{ textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Showing {safePage * ROWS_PER_PAGE + 1}–{Math.min((safePage + 1) * ROWS_PER_PAGE, totalCount)} of {totalCount} results
              </Typography>
              <Stack direction="row" spacing={0.75} alignItems="center">
                <Button
                  size="small" variant="outlined" color="inherit"
                  disabled={safePage === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  sx={{ minWidth: 80, fontSize: "0.75rem", fontWeight: 600, borderColor: "divider" }}
                >
                  Previous
                </Button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i).map((i) => (
                  <Button
                    key={i} size="small"
                    variant={i === safePage ? "contained" : "outlined"}
                    color={i === safePage ? "primary" : "inherit"}
                    onClick={() => setPage(i)}
                    sx={{ minWidth: 36, fontSize: "0.78rem", fontWeight: 700,
                      borderColor: i === safePage ? "primary.main" : "divider",
                      px: 0 }}
                  >
                    {i + 1}
                  </Button>
                ))}
                {totalPages > 5 && <Typography variant="caption" color="text.secondary">…</Typography>}
                <Button
                  size="small" variant="outlined" color="inherit"
                  disabled={safePage >= totalPages - 1}
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  sx={{ minWidth: 60, fontSize: "0.75rem", fontWeight: 600, borderColor: "divider" }}
                >
                  Next
                </Button>
              </Stack>
            </Stack>
          )}

        </CardContent>
      </Card>

      {/* DELETE DIALOG */}
      <Dialog open={Boolean(regionToDelete)} onClose={() => !deletingId && setRegionToDelete(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Delete IFD Region</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete <strong>{regionToDelete?.regionName}</strong>? This action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRegionToDelete(null)} disabled={Boolean(deletingId)}>Cancel</Button>
          <LoadingButton onClick={handleConfirmDelete} variant="contained" color="error" loading={Boolean(deletingId)}>
            Delete
          </LoadingButton>
        </DialogActions>
      </Dialog>

      {/* SNACKBAR */}
      <Snackbar open={snackbar.open} autoHideDuration={4000}
        onClose={() => setSnackbar((p) => ({ ...p, open: false }))}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}>
        <Alert severity={snackbar.severity} variant="filled"
          onClose={() => setSnackbar((p) => ({ ...p, open: false }))}
          sx={{ width: "100%" }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Stack>
  );
}
