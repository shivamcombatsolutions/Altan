import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as Yup from "yup";
import {
  Alert,
  Avatar,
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
  MenuItem,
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
import type { TextFieldProps } from "@mui/material/TextField";
import { LoadingButton } from "@mui/lab";
import { Icon } from "@iconify/react";
import { Eye, Edit2, ToggleLeft, ToggleRight, Trash2 } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { FormProvider, RHFTextField } from "../../components/hook-form";
import {
  deleteCustomer,
  getCustomerDetails,
  getCustomers,
  CustomerListItem,
  updateCustomer,
} from "../../api/customers";
import { paths } from "../../routes/paths";
import { getApiErrorMessage } from "../../utils/api-error";

// ── unchanged helpers ────────────────────────────────────────────────────────

const handlePhoneInput: TextFieldProps["onInput"] = (event) => {
  const input = event.target as HTMLInputElement;
  input.value = input.value.replace(/[^0-9]/g, "");
};

type CustomerTableColumnId = "fullName" | "companyName" | "companyEmail" | "companyPhone";

type Customer = {
  id: string;
  fullName: string;
  email: string;
  companyName: string;
  companyEmail: string;
  companyPhone: string;
  companyAddress: string;
  personalPhone: string;
  status: string;
};

type EditCustomerFormValues = {
  fullName: string;
  email: string;
  companyName: string;
  companyEmail: string;
  companyPhone: string;
  companyAddress: string;
  personalPhone: string;
};

type SnackbarState = { open: boolean; message: string; severity: "error" | "success" | "warning" | "info" };

const EMPTY_EDIT_FORM: EditCustomerFormValues = {
  fullName: "", email: "", companyName: "", companyEmail: "",
  companyPhone: "", companyAddress: "", personalPhone: "",
};

function normalizeCustomer(item: any): Customer {
  return {
    id: item.id || item.customer_id || item.user_id || `customer-${Date.now()}`,
    fullName: item.full_name || item.fullName || item.name || "Unnamed Customer",
    email: item.email || "",
    companyName: item.company_name || item.companyName || item.company || "-",
    companyEmail: item.company_email || item.companyEmail || "",
    companyPhone: item.company_phone || item.companyPhone || "",
    companyAddress: item.company_address || item.companyAddress || "",
    personalPhone: item.personal_phone || item.personalPhone || "",
    status: item.status || "Active",
  };
}

function getEditFormValues(customer: Customer): EditCustomerFormValues {
  return {
    fullName: customer.fullName, email: customer.email,
    companyName: customer.companyName, companyEmail: customer.companyEmail,
    companyPhone: customer.companyPhone, companyAddress: customer.companyAddress,
    personalPhone: customer.personalPhone,
  };
}

const initials = (name: string) =>
  name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase();

const avatarBg = (name: string) => {
  const colors = ["#1d4ed8", "#15803d", "#b45309", "#7e22ce", "#0e7490", "#be123c", "#c2410c"];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return colors[Math.abs(hash) % colors.length];
};

const ROWS_PER_PAGE = 10;

const labelSx = {
  textTransform: "uppercase" as const,
  letterSpacing: "0.06em",
  display: "block",
  mb: 0.75,
};

// ── Component ────────────────────────────────────────────────────────────────

export default function CustomerListView() {
  const navigate = useNavigate();
  const location = useLocation();

  // ── state (all unchanged) ──
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState("All Types");
  const [filterStatus, setFilterStatus] = useState("All Status");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [orderBy] = useState<CustomerTableColumnId>("fullName");
  const [order] = useState<"asc" | "desc">("asc");
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [customerToView, setCustomerToView] = useState<Customer | null>(null);
  const [customerToEdit, setCustomerToEdit] = useState<Customer | null>(null);
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null);
  const [isViewing, setIsViewing] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(
    (location.state as { successMessage?: string } | null)?.successMessage || null,
  );
  const [snackbar, setSnackbar] = useState<SnackbarState>({ open: false, message: "", severity: "info" });

  const userSchema = Yup.object({
    fullName: Yup.string().required("Full name is required").min(2, "Too short"),
    email: Yup.string().email("Invalid email").required("Email is required"),
    companyName: Yup.string().required("Company name is required"),
    companyEmail: Yup.string().email("Invalid company email").required("Company email is required"),
    companyPhone: Yup.string().matches(/^[0-9]{10}$/, "Enter valid 10 digit phone number").required("Company phone is required"),
    companyAddress: Yup.string().required("Company address is required"),
    personalPhone: Yup.string().matches(/^[0-9]{10}$/, "Enter valid 10 digit phone number").required("Personal phone is required"),
  });

  const editMethods = useForm<EditCustomerFormValues>({
    resolver: yupResolver(userSchema),
    defaultValues: EMPTY_EDIT_FORM,
  });
  const { reset, handleSubmit } = editMethods;

  const showSnackbar = (message: string, severity: SnackbarState["severity"] = "success") =>
    setSnackbar({ open: true, message, severity });

  useEffect(() => {
    if (!successMessage) return;
    const t = window.setTimeout(() => setSuccessMessage(null), 4000);
    return () => window.clearTimeout(t);
  }, [successMessage]);

  useEffect(() => {
    const load = async () => {
      setLoading(true); setError(null);
      try {
        const data = await getCustomers();
        const items = Array.isArray(data) ? data : (data.customers ?? data.data ?? data.results ?? []);
        setCustomers(items.map((item: CustomerListItem) => normalizeCustomer(item)));
      } catch (err: any) {
        setError(getApiErrorMessage(err, "Unable to load customers right now."));
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  useEffect(() => { setPage(0); }, [searchQuery, filterType, filterStatus]);

  // ── filtering / sorting (unchanged logic) ──
  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return customers.filter((c) => {
      const matchesSearch = !q ||
        c.fullName.toLowerCase().includes(q) ||
        c.companyName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q);
      const matchesStatus = filterStatus === "All Status" || c.status === filterStatus;
      return matchesSearch && matchesStatus;
    });
  }, [customers, searchQuery, filterStatus]);

  const sortedCustomers = useMemo(() => {
    const sorted = [...filteredCustomers].sort((a, b) => {
      const result = a[orderBy].localeCompare(b[orderBy]);
      return order === "asc" ? result : -result;
    });
    return sorted;
  }, [filteredCustomers, order, orderBy]);

  const totalCount = sortedCustomers.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / ROWS_PER_PAGE));
  const safePage   = Math.min(page, totalPages - 1);
  const paginatedCustomers = useMemo(
    () => sortedCustomers.slice(safePage * ROWS_PER_PAGE, (safePage + 1) * ROWS_PER_PAGE),
    [sortedCustomers, safePage],
  );

  // ── handlers (all unchanged) ──
  const fetchCustomerDetails = async (customer: Customer) => {
    try {
      const response = await getCustomerDetails(customer.id);
      return normalizeCustomer({ ...customer, ...(response?.data ?? response) });
    } catch (err: any) {
      throw new Error(getApiErrorMessage(err, "Unable to load customer details right now."));
    }
  };

  const handleViewClick = async (customer: Customer) => {
    setError(null); setIsViewing(true); setCustomerToView(customer);
    try {
      const detailed = await fetchCustomerDetails(customer);
      setCustomerToView(detailed);
    } catch (err: any) {
      setError(err.message || "Unable to load customer details right now.");
      setCustomerToView(null);
    } finally { setIsViewing(false); }
  };

  const handleEditClick = async (customer: Customer) => {
    setError(null); setIsUpdating(true);
    try {
      const detailed = await fetchCustomerDetails(customer);
      setCustomerToEdit(detailed);
      reset(getEditFormValues(detailed));
    } catch (err: any) {
      setError(err.message || "Unable to load customer details right now.");
      setCustomerToEdit(null);
    } finally { setIsUpdating(false); }
  };

  const handleConfirmDelete = async () => {
    if (!customerToDelete) return;
    setIsDeleting(true); setError(null);
    try {
      await deleteCustomer(customerToDelete.id);
      setCustomers((prev) => prev.filter((c) => c.id !== customerToDelete.id));
      showSnackbar("Record deleted successfully.");
      setCustomerToDelete(null);
    } catch (err: any) {
      setError(getApiErrorMessage(err, "Unable to delete customer right now."));
    } finally { setIsDeleting(false); }
  };

  const onSubmit = handleSubmit(async (formValues) => {
    if (!customerToEdit) return;
    setIsUpdating(true); setError(null);
    const payload = {
      full_name: formValues.fullName.trim(), email: formValues.email.trim(),
      company_name: formValues.companyName.trim(), company_email: formValues.companyEmail.trim(),
      company_phone: formValues.companyPhone.trim(), company_address: formValues.companyAddress.trim(),
      personal_phone: formValues.personalPhone.trim(), status: customerToEdit.status || "Active",
    };
    try {
      const response = await updateCustomer(customerToEdit.id, payload);
      const updated = normalizeCustomer({
        ...customerToEdit, ...payload, ...(response?.data ?? response),
        id: response?.id || response?.customer_id || response?.data?.id || response?.data?.customer_id || customerToEdit.id,
      });
      setCustomers((prev) => prev.map((c) => c.id === customerToEdit.id ? updated : c));
      setSuccessMessage(`Customer ${updated.fullName} updated successfully.`);
      setCustomerToEdit(null);
      reset(EMPTY_EDIT_FORM);
    } catch (err: any) {
      setError(getApiErrorMessage(err, "Unable to update customer right now."));
    } finally { setIsUpdating(false); }
  });

  // ── render ───────────────────────────────────────────────────────────────

  return (
    <Stack spacing={2.5}>

      {/* Page heading */}
      <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ sm: "flex-start" }}
        justifyContent="space-between" gap={2}>
        <Box>
          <Typography variant="h5" fontWeight={700} mb={0.5}>Customer Master</Typography>
          <Typography variant="body2" color="text.secondary">
            Centrally manage your stormwater consultancy client accounts and tiered contacts.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5} flexShrink={0}>
          <Button variant="outlined" color="inherit"
            startIcon={<Icon icon="eva:sync-outline" width={17} />}
            sx={{ fontWeight: 600, fontSize: "0.85rem" }}>
            CRM Sync
          </Button>
          <Button variant="contained" color="primary"
            startIcon={<Icon icon="eva:person-add-outline" width={17} />}
            onClick={() => navigate(paths.dashboard.management.customers.create)}
            sx={{ fontWeight: 600, fontSize: "0.85rem" }}>
            New Customer
          </Button>
        </Stack>
      </Stack>

      {successMessage && <Alert severity="success">{successMessage}</Alert>}
      {error && <Alert severity="error">{error}</Alert>}

      {/* Filter bar */}
      <Card sx={{ borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
        <CardContent sx={{ p: 2 }}>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr auto auto" }, gap: 2 }}>
            <Box>
              <Typography variant="caption" fontWeight={700} color="text.secondary" sx={labelSx}>
                Keyword Search
              </Typography>
              <TextField fullWidth placeholder="Search by name, company or email..."
                value={searchQuery} size="small"
                onChange={(e) => setSearchQuery(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Icon icon="eva:search-outline" width={16} color="#9ca3af" />
                    </InputAdornment>
                  ),
                }} />
            </Box>
            <Box sx={{ minWidth: 160 }}>
              <Typography variant="caption" fontWeight={700} color="text.secondary" sx={labelSx}>
                Customer Type
              </Typography>
              <TextField select fullWidth size="small" value={filterType}
                onChange={(e) => setFilterType(e.target.value)}>
                {["All Types", "Corporate", "Individual", "Government"].map((t) => (
                  <MenuItem key={t} value={t}>{t}</MenuItem>
                ))}
              </TextField>
            </Box>
            <Box sx={{ minWidth: 150 }}>
              <Typography variant="caption" fontWeight={700} color="text.secondary" sx={labelSx}>
                Status
              </Typography>
              <TextField select fullWidth size="small" value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}>
                {["All Status", "Active", "Inactive"].map((s) => (
                  <MenuItem key={s} value={s}>{s}</MenuItem>
                ))}
              </TextField>
            </Box>
          </Box>
        </CardContent>
      </Card>

      {/* Table card */}
      <Card sx={{ borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
        <CardContent sx={{ p: 0 }}>
          {loading ? (
            <Stack alignItems="center" py={6}>
              <Typography color="text.secondary">Loading customers...</Typography>
            </Stack>
          ) : filteredCustomers.length === 0 ? (
            <Stack alignItems="center" spacing={1.5} py={8}>
              <Icon icon="eva:people-outline" width={36} color="#ccc" />
              <Typography variant="subtitle2" color="text.secondary">No customers found</Typography>
              <Button variant="contained" size="small"
                startIcon={<Icon icon="eva:person-add-outline" width={16} />}
                onClick={() => navigate(paths.dashboard.management.customers.create)}>
                Create Customer
              </Button>
            </Stack>
          ) : (
            <>
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow sx={{ bgcolor: "background.default" }}>
                      {[
                        { label: "Customer Name" },
                        { label: "Company" },
                        { label: "Email" },
                        { label: "Type" },
                        { label: "Status" },
                        { label: "Actions", align: "right" as const },
                      ].map((col) => (
                        <TableCell key={col.label} align={col.align}
                          sx={{ fontWeight: 700, fontSize: "0.7rem", letterSpacing: "0.06em",
                            textTransform: "uppercase", color: "text.secondary",
                            borderBottom: "1px solid", borderColor: "divider", py: 1.5 }}>
                          {col.label}
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {paginatedCustomers.map((customer) => (
                      <TableRow hover key={customer.id} sx={{ "&:last-child td": { borderBottom: 0 } }}>

                        {/* Customer Name */}
                        <TableCell sx={{ py: 2 }}>
                          <Stack direction="row" spacing={1.5} alignItems="center">
                            <Avatar sx={{ width: 36, height: 36, fontSize: "0.75rem", fontWeight: 700,
                              bgcolor: avatarBg(customer.fullName), flexShrink: 0 }}>
                              {initials(customer.fullName)}
                            </Avatar>
                            <Box>
                              <Typography variant="subtitle2" fontWeight={700} lineHeight={1.3}>
                                {customer.fullName}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {customer.companyPhone || customer.personalPhone || "—"}
                              </Typography>
                            </Box>
                          </Stack>
                        </TableCell>

                        {/* Company */}
                        <TableCell sx={{ py: 2 }}>
                          <Typography variant="body2">{customer.companyName}</Typography>
                        </TableCell>

                        {/* Email */}
                        <TableCell sx={{ py: 2 }}>
                          <Typography variant="body2" color="text.secondary">
                            {customer.companyEmail || customer.email || "—"}
                          </Typography>
                        </TableCell>

                        {/* Type — derived from status/data; show Corporate as default */}
                        <TableCell sx={{ py: 2 }}>
                          <Chip label="CORPORATE" size="small"
                            sx={{ fontWeight: 700, fontSize: "0.62rem", borderRadius: 1, height: 20,
                              bgcolor: "background.default", color: "text.secondary",
                              border: "1px solid", borderColor: "divider" }} />
                        </TableCell>

                        {/* Status */}
                        <TableCell sx={{ py: 2 }}>
                          <Stack direction="row" alignItems="center" spacing={0.75}>
                            <Box sx={{ width: 7, height: 7, borderRadius: "50%",
                              bgcolor: customer.status === "Active" ? "#1d4ed8" : "#9ca3af" }} />
                            <Typography variant="body2" fontWeight={600}
                              color={customer.status === "Active" ? "primary.main" : "text.disabled"}>
                              {customer.status}
                            </Typography>
                          </Stack>
                        </TableCell>

                        {/* Actions */}
                        <TableCell align="right" sx={{ py: 2 }}>
                          <Stack direction="row" spacing={0.25} justifyContent="flex-end">
                            <Tooltip title="View">
                              <IconButton size="small"
                                onClick={() => void handleViewClick(customer)}
                                sx={{ color: "text.secondary", "&:hover": { color: "primary.main", bgcolor: "action.hover" } }}>
                                <Eye size={15} />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Edit">
                              <IconButton size="small"
                                onClick={() => void handleEditClick(customer)}
                                sx={{ color: "text.secondary", "&:hover": { color: "primary.main", bgcolor: "action.hover" } }}>
                                <Edit2 size={15} />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title={customer.status === "Active" ? "Deactivate" : "Activate"}>
                              <IconButton size="small"
                                onClick={() =>
                                  setCustomers((prev) =>
                                    prev.map((c) => c.id === customer.id
                                      ? { ...c, status: c.status === "Active" ? "Inactive" : "Active" }
                                      : c)
                                  )
                                }
                                sx={{ color: "text.secondary", "&:hover": { color: "warning.main", bgcolor: "action.hover" } }}>
                                {customer.status === "Active" ? <ToggleRight size={15} /> : <ToggleLeft size={15} />}
                              </IconButton>
                            </Tooltip>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>

              {/* Pagination */}
              <Stack direction={{ xs: "column", sm: "row" }} alignItems="center"
                justifyContent="space-between" sx={{ px: 3, py: 2, borderTop: "1px solid", borderColor: "divider" }}>
                <Typography variant="caption" color="text.secondary" fontWeight={600}
                  sx={{ textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  Showing {safePage * ROWS_PER_PAGE + 1}–{Math.min((safePage + 1) * ROWS_PER_PAGE, totalCount)} of {totalCount} customers
                </Typography>
                <Stack direction="row" spacing={0.75} alignItems="center">
                  <IconButton size="small" disabled={safePage === 0} onClick={() => setPage((p) => p - 1)}
                    sx={{ border: "1px solid", borderColor: "divider", borderRadius: 1, width: 32, height: 32 }}>
                    <Icon icon="mdi:chevron-left" width={18} />
                  </IconButton>
                  {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i).map((i) => (
                    <Button key={i} size="small"
                      variant={i === safePage ? "contained" : "outlined"}
                      color={i === safePage ? "primary" : "inherit"}
                      onClick={() => setPage(i)}
                      sx={{ minWidth: 36, width: 36, height: 32, fontSize: "0.78rem",
                        fontWeight: 700, borderColor: i === safePage ? "primary.main" : "divider", px: 0 }}>
                      {i + 1}
                    </Button>
                  ))}
                  {totalPages > 5 && <Typography variant="caption" color="text.secondary">…</Typography>}
                  <IconButton size="small" disabled={safePage >= totalPages - 1} onClick={() => setPage((p) => p + 1)}
                    sx={{ border: "1px solid", borderColor: "divider", borderRadius: 1, width: 32, height: 32 }}>
                    <Icon icon="mdi:chevron-right" width={18} />
                  </IconButton>
                </Stack>
              </Stack>
            </>
          )}
        </CardContent>
      </Card>

      {/* ── Dialogs (logic unchanged) ── */}

      {/* Delete */}
      <Dialog open={Boolean(customerToDelete)} onClose={() => { if (!isDeleting) setCustomerToDelete(null); }} maxWidth="sm" fullWidth>
        <DialogTitle>Delete Customer</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {customerToDelete
              ? `Are you sure you want to delete ${customerToDelete.fullName}?`
              : "Are you sure you want to delete this customer?"}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCustomerToDelete(null)} disabled={isDeleting}>Cancel</Button>
          <LoadingButton variant="contained" color="error" onClick={handleConfirmDelete} loading={isDeleting}>Delete</LoadingButton>
        </DialogActions>
      </Dialog>

      {/* Edit */}
      {customerToEdit && (
        <FormProvider methods={editMethods} onSubmit={onSubmit}>
          <Dialog open={Boolean(customerToEdit)}
            onClose={() => { if (!isUpdating) { setCustomerToEdit(null); reset(EMPTY_EDIT_FORM); } }}
            maxWidth="sm" fullWidth>
            <DialogTitle>Edit Customer</DialogTitle>
            <DialogContent>
              <Stack spacing={2} sx={{ pt: 1 }}>
                <RHFTextField name="fullName" label="Full Name" />
                <RHFTextField name="email" label="Email Address" />
                <RHFTextField name="companyName" label="Company Name" />
                <RHFTextField name="companyEmail" label="Company Email" />
                <RHFTextField name="companyPhone" label="Company Phone"
                  onInput={handlePhoneInput} inputProps={{ inputMode: "numeric", pattern: "[0-9]*", maxLength: 10 }} />
                <RHFTextField name="personalPhone" label="Personal Phone"
                  onInput={handlePhoneInput} inputProps={{ inputMode: "numeric", pattern: "[0-9]*", maxLength: 10 }} />
                <RHFTextField name="companyAddress" label="Company Address" multiline minRows={2} />
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => { setCustomerToEdit(null); reset(EMPTY_EDIT_FORM); }} disabled={isUpdating}>Cancel</Button>
              <LoadingButton type="submit" variant="contained" loading={isUpdating}>Save Changes</LoadingButton>
            </DialogActions>
          </Dialog>
        </FormProvider>
      )}

      {/* View */}
      <Dialog open={Boolean(customerToView)}
        onClose={() => { if (!isViewing) setCustomerToView(null); }} maxWidth="sm" fullWidth>
        <DialogTitle>Customer Details</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {isViewing ? (
              <Typography color="text.secondary">Loading customer details...</Typography>
            ) : (
              <>
                {[
                  { label: "Full Name",        value: customerToView?.fullName },
                  { label: "Email Address",    value: customerToView?.email },
                  { label: "Company Name",     value: customerToView?.companyName },
                  { label: "Company Email",    value: customerToView?.companyEmail },
                  { label: "Company Phone",    value: customerToView?.companyPhone },
                  { label: "Personal Phone",   value: customerToView?.personalPhone },
                  { label: "Status",           value: customerToView?.status },
                ].map((f) => (
                  <TextField key={f.label} label={f.label} value={f.value || ""} fullWidth InputProps={{ readOnly: true }} />
                ))}
                <TextField label="Company Address" value={customerToView?.companyAddress || ""}
                  fullWidth multiline minRows={2} InputProps={{ readOnly: true }} />
              </>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCustomerToView(null)} disabled={isViewing}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar open={snackbar.open} autoHideDuration={4000}
        onClose={() => setSnackbar((p) => ({ ...p, open: false }))}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}>
        <Alert severity={snackbar.severity} variant="filled"
          onClose={() => setSnackbar((p) => ({ ...p, open: false }))} sx={{ width: "100%" }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Stack>
  );
}
