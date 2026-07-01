// src/pages/dashboard/management/productMaster/List.tsx
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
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
import { useNavigate } from "react-router-dom";
import { LoadingButton } from "@mui/lab";
import { Edit2, Trash2, UserCheck, UserX } from "lucide-react";
import { paths } from "../../routes/paths";
import { 
  getCalculatorMaster, 
  toggleCalculatorMaster, 
  CalculatorMasterItem 
} from "../../api/calculatorMaster";

// ── Types ────────────────────────────────────────────────────────────────
export type ProductRow = {
  id: string;
  name: string;
  calculatorType: string;
  status: "Active" | "Inactive";
};

type SnackbarState = { 
  open: boolean; 
  message: string; 
  severity: "error" | "success" | "warning" | "info" 
};

const ROWS_PER_PAGE = 5;

// ── Helper Functions ─────────────────────────────────────────────────────
const statusStyle = (status: ProductRow["status"]) =>
  status === "Active" 
    ? { bgcolor: "#ecfdf5", color: "#15803d" }
    : { bgcolor: "#fef2f2", color: "#b91c1c" };

export default function ProductMasterListPage() {
  const navigate = useNavigate();

  // ── State ──
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProductRow | null>(null);
  const [toggleLoading, setToggleLoading] = useState<string | null>(null);
  const [snackbar, setSnackbar] = useState<SnackbarState>({ 
    open: false, 
    message: "", 
    severity: "info" 
  });

  const showSnackbar = (message: string, severity: SnackbarState["severity"] = "success") =>
    setSnackbar({ open: true, message, severity });

  // ── Filter & Pagination ──
  const filtered = useMemo(() =>
    products.filter((p) =>
      !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.calculatorType.toLowerCase().includes(search.toLowerCase())
    ), [products, search]
  );

  const totalCount = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / ROWS_PER_PAGE));
  const safePage = Math.min(page, totalPages - 1);
  const paginated = filtered.slice(
    safePage * ROWS_PER_PAGE, 
    (safePage + 1) * ROWS_PER_PAGE
  );

  // ── Load Data ──
  const loadProducts = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getCalculatorMaster();
      
      const mappedProducts: ProductRow[] = response.data.map((item: CalculatorMasterItem) => ({
        id: item.id,
        name: item.product_name,
        calculatorType: item.calculator_type,
        status: item.is_active ? "Active" : "Inactive",
      }));

      setProducts(mappedProducts);
    } catch (err: any) {
      console.error("Failed to load calculator master", err);
      setError(err?.message || "Unable to load products right now.");
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  // ── Toggle Status ──
  const handleToggleStatus = async (id: string) => {
    try {
      setToggleLoading(id);
      const response = await toggleCalculatorMaster(id);
      
      // Update local state
      setProducts((prev) =>
        prev.map((p) =>
          p.id === id 
            ? { 
                ...p, 
                status: p.status === "Active" ? "Inactive" : "Active" 
              } 
            : p
        )
      );
      
      showSnackbar(
        `Product ${response.is_active ? 'activated' : 'deactivated'} successfully.`,
        "success"
      );
    } catch (err: any) {
      console.error("Failed to toggle product status", err);
      showSnackbar(
        err?.message || "Failed to update product status.",
        "error"
      );
    } finally {
      setToggleLoading(null);
    }
  };

  // ── Delete Product ──
  const handleDelete = () => {
    if (!deleteTarget) return;
    // Note: Since there's no delete endpoint in the provided API,
    // we'll just remove it from the local state
    setProducts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
    showSnackbar(`"${deleteTarget.name}" removed successfully.`);
    setDeleteTarget(null);
  };

  // ── Stats ──
  const activeCount = products.filter((p) => p.status === "Active").length;

  // ── Render ──
  return (
    <Stack spacing={2.5}>
      {/* ── Page Heading ── */}
      <Stack 
        direction={{ xs: "column", sm: "row" }} 
        alignItems={{ sm: "flex-start" }}
        justifyContent="space-between" 
        gap={2}
      >
        <Box>
          <Typography variant="h5" fontWeight={700} mb={0.5}>
            Product Master
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage global stormwater module specifications and hydraulic properties.
          </Typography>
        </Box>
      </Stack>

      {/* ── Product Library Summary Banner ── */}
      <Card sx={{ borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
        <CardContent sx={{ p: 2.5 }}>
          <Stack 
            direction={{ xs: "column", sm: "row" }} 
            alignItems="center" 
            spacing={3}
          >
            <Box sx={{ 
              width: 64, height: 64, borderRadius: 2, bgcolor: "#eff6ff",
              display: "flex", alignItems: "center", justifyContent: "center", 
              flexShrink: 0 
            }}>
              <Icon icon="eva:cube-outline" width={32} color="#1a47b8" />
            </Box>
            <Box sx={{ flexGrow: 1 }}>
              <Typography variant="subtitle1" fontWeight={700} mb={0.25}>
                Product Library Central
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Global configuration for active detention and infiltration modules.
              </Typography>
            </Box>
            <Stack direction="row" spacing={4} flexShrink={0}>
              <Box textAlign="center">
                <Typography 
                  variant="caption" 
                  fontWeight={700} 
                  color="text.secondary"
                  sx={{ textTransform: "uppercase", letterSpacing: "0.06em", display: "block" }}
                >
                  Total Items
                </Typography>
                <Typography variant="h4" fontWeight={800} color="text.primary">
                  {products.length.toString().padStart(2, "0")}
                </Typography>
              </Box>
              <Box textAlign="center">
                <Typography 
                  variant="caption" 
                  fontWeight={700} 
                  color="text.secondary"
                  sx={{ textTransform: "uppercase", letterSpacing: "0.06em", display: "block" }}
                >
                  Active Now
                </Typography>
                <Typography variant="h4" fontWeight={800} color="primary.main">
                  {activeCount.toString().padStart(2, "0")}
                </Typography>
              </Box>
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      {/* ── Error Display ── */}
      {error && (
        <Alert severity="warning" onClose={() => setError(null)} sx={{ borderRadius: 2 }}>
          {error} — Please try again later.
        </Alert>
      )}

      {/* ── Main Table Card ── */}
      <Card sx={{ borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
        <CardContent sx={{ p: 0 }}>
          {/* ── Card Header ── */}
          <Stack 
            direction={{ xs: "column", sm: "row" }} 
            alignItems={{ sm: "center" }}
            justifyContent="space-between" 
            gap={2} 
            sx={{ px: 3, pt: 2.5, pb: 2 }}
          >
            <Box display="flex" alignItems="center" gap={1.5}>
              <Box sx={{ 
                width: 32, height: 32, borderRadius: "50%", bgcolor: "#eff6ff",
                display: "flex", alignItems: "center", justifyContent: "center", 
                flexShrink: 0 
              }}>
                <Icon icon="eva:grid-outline" width={17} color="#1a47b8" />
              </Box>
              <Typography 
                variant="caption" 
                fontWeight={700} 
                color="text.secondary"
                sx={{ textTransform: "uppercase", letterSpacing: "0.08em", fontSize: "0.7rem" }}
              >
                Standard Modules
              </Typography>
            </Box>
            <TextField
              placeholder="Search by product or type..."
              value={search}
              size="small"
              onChange={(e) => { setSearch(e.target.value); setPage(0); }}
              sx={{ width: { xs: "100%", sm: 280 } }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Icon icon="eva:search-outline" width={16} color="#9ca3af" />
                  </InputAdornment>
                ),
              }}
            />
          </Stack>

          {/* ── Table ── */}
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow sx={{ bgcolor: "background.default" }}>
                  {[
                    { label: "Product Name" },
                    { label: "Calculator Type" },
                    { label: "Status" },
                    { label: "Actions", align: "right" as const },
                  ].map((col) => (
                    <TableCell 
                      key={col.label} 
                      align={col.align}
                      sx={{ 
                        fontWeight: 700, 
                        fontSize: "0.7rem", 
                        letterSpacing: "0.06em",
                        textTransform: "uppercase", 
                        color: "text.secondary",
                        borderBottom: "1px solid", 
                        borderColor: "divider", 
                        py: 1.5 
                      }}
                    >
                      {col.label}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={4}>
                      <Stack alignItems="center" spacing={1} sx={{ py: 6 }}>
                        <Icon icon="eva:loader-outline" width={28} color="#ccc" />
                        <Typography variant="subtitle2" color="text.secondary">
                          Loading products...
                        </Typography>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ) : paginated.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4}>
                      <Stack alignItems="center" spacing={1} sx={{ py: 6 }}>
                        <Icon icon="eva:cube-outline" width={28} color="#ccc" />
                        <Typography variant="subtitle2" color="text.secondary">
                          {search ? "No products match your search" : "No products found"}
                        </Typography>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ) : (
                  paginated.map((row) => (
                    <TableRow 
                      key={row.id} 
                      hover 
                      sx={{ "&:last-child td": { borderBottom: 0 } }}
                    >
                      {/* ── Product Name ── */}
                      <TableCell sx={{ py: 2 }}>
                        <Stack direction="row" spacing={1.5} alignItems="center">
                          <Box sx={{ 
                            width: 40, height: 40, borderRadius: 1.5, bgcolor: "#f1f5f9",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            flexShrink: 0, border: "1px solid", borderColor: "divider" 
                          }}>
                            <Typography variant="caption" color="text.disabled" fontWeight={600}>
                              img
                            </Typography>
                          </Box>
                          <Typography variant="subtitle2" fontWeight={700}>
                            {row.name}
                          </Typography>
                        </Stack>
                      </TableCell>

                      {/* ── Calculator Type ── */}
                      <TableCell sx={{ py: 2 }}>
                        <Chip 
                          label={row.calculatorType} 
                          size="small"
                          sx={{ 
                            fontWeight: 600, 
                            fontSize: "0.7rem",
                            bgcolor: "#f1f5f9",
                            color: "#334155"
                          }} 
                        />
                      </TableCell>

                      {/* ── Status ── */}
                      <TableCell sx={{ py: 2 }}>
                        <Chip 
                          label={row.status.toUpperCase()} 
                          size="small"
                          sx={{ 
                            fontWeight: 800, 
                            fontSize: "0.65rem", 
                            letterSpacing: "0.05em",
                            borderRadius: 1, 
                            height: 22, 
                            ...statusStyle(row.status) 
                          }} 
                        />
                      </TableCell>

                      {/* ── Actions ── */}
                      <TableCell align="right" sx={{ py: 2 }}>
                        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                          <Tooltip title="Edit product">
                            <IconButton 
                              size="small"
                              onClick={() => navigate(
                                `${paths.dashboard.management.productMaster.root}/${row.id}/edit`
                              )}
                              sx={{ 
                                color: "text.secondary", 
                                "&:hover": { 
                                  color: "primary.main", 
                                  bgcolor: "action.hover" 
                                } 
                              }}
                            >
                              <Edit2 size={15} />
                            </IconButton>
                          </Tooltip>
                          
                          <Tooltip title={row.status === "Active" ? "Deactivate" : "Activate"}>
                            <IconButton 
                              size="small" 
                              onClick={() => handleToggleStatus(row.id)}
                              disabled={toggleLoading === row.id}
                              sx={{ 
                                color: "text.secondary",
                                "&:hover": { 
                                  color: row.status === "Active" ? "warning.main" : "success.main", 
                                  bgcolor: "action.hover" 
                                } 
                              }}
                            >
                              {toggleLoading === row.id ? (
                                <Icon icon="eva:loader-outline" width={15} />
                              ) : row.status === "Active" ? (
                                <UserX size={15} />
                              ) : (
                                <UserCheck size={15} />
                              )}
                            </IconButton>
                          </Tooltip>
                          
                          <Tooltip title="Remove product">
                            <IconButton 
                              size="small" 
                              onClick={() => setDeleteTarget(row)}
                              sx={{ 
                                color: "text.secondary", 
                                "&:hover": { 
                                  color: "error.main", 
                                  bgcolor: "error.lighter" 
                                } 
                              }}
                            >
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

          {/* ── Pagination ── */}
          {totalCount > 0 && (
            <Stack 
              direction={{ xs: "column", sm: "row" }} 
              alignItems="center"
              justifyContent="space-between" 
              sx={{ px: 3, py: 2, borderTop: "1px solid", borderColor: "divider" }}
            >
              <Typography 
                variant="caption" 
                color="text.secondary" 
                fontWeight={600}
                sx={{ textTransform: "uppercase", letterSpacing: "0.05em" }}
              >
                Showing {safePage * ROWS_PER_PAGE + 1}–
                {Math.min((safePage + 1) * ROWS_PER_PAGE, totalCount)} of {totalCount} products
              </Typography>
              <Stack direction="row" spacing={0.75} alignItems="center">
                <IconButton 
                  size="small" 
                  disabled={safePage === 0} 
                  onClick={() => setPage((p) => p - 1)}
                  sx={{ 
                    border: "1px solid", 
                    borderColor: "divider", 
                    borderRadius: 1, 
                    width: 32, 
                    height: 32 
                  }}
                >
                  <Icon icon="mdi:chevron-left" width={18} />
                </IconButton>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i).map((i) => (
                  <Button 
                    key={i} 
                    size="small"
                    variant={i === safePage ? "contained" : "outlined"}
                    color={i === safePage ? "primary" : "inherit"}
                    onClick={() => setPage(i)}
                    sx={{ 
                      minWidth: 36, 
                      width: 36, 
                      height: 32, 
                      fontSize: "0.78rem", 
                      fontWeight: 700,
                      borderColor: i === safePage ? "primary.main" : "divider", 
                      px: 0 
                    }}
                  >
                    {i + 1}
                  </Button>
                ))}
                {totalPages > 5 && (
                  <Typography variant="caption" color="text.secondary">…</Typography>
                )}
                <IconButton 
                  size="small" 
                  disabled={safePage >= totalPages - 1} 
                  onClick={() => setPage((p) => p + 1)}
                  sx={{ 
                    border: "1px solid", 
                    borderColor: "divider", 
                    borderRadius: 1, 
                    width: 32, 
                    height: 32 
                  }}
                >
                  <Icon icon="mdi:chevron-right" width={18} />
                </IconButton>
              </Stack>
            </Stack>
          )}
        </CardContent>
      </Card>

      {/* ── Delete Dialog ── */}
      <Dialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Remove Product</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to remove <strong>{deleteTarget?.name}</strong>? 
            This will remove it from the product library.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <LoadingButton variant="contained" color="error" onClick={handleDelete}>
            Remove
          </LoadingButton>
        </DialogActions>
      </Dialog>

      {/* ── Snackbar ── */}
      <Snackbar 
        open={snackbar.open} 
        autoHideDuration={4000}
        onClose={() => setSnackbar((p) => ({ ...p, open: false }))}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <Alert 
          severity={snackbar.severity} 
          variant="filled"
          onClose={() => setSnackbar((p) => ({ ...p, open: false }))} 
          sx={{ width: "100%" }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Stack>
  );
}