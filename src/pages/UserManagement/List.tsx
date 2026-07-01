import { useEffect, useMemo, useState } from "react";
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
import { getInternalUsers, InternalUserItem } from "../../api/internalUsers";

export type UserRow = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: "Admin" | "Manager" | "Staff" | "Customer";
  status: "Active" | "Inactive";
  avatarUrl?: string;
};

export const STATIC_USERS: UserRow[] = [
  { id: "1", firstName: "Julian",  lastName: "Danvers", email: "j.danvers@atlan.eng",  role: "Admin",    status: "Active" },
  { id: "2", firstName: "Sarah",   lastName: "Miller",  email: "s.miller@atlan.eng",   role: "Manager",  status: "Active" },
  { id: "3", firstName: "Robert",  lastName: "Kovic",   email: "r.kovic@atlan.eng",    role: "Staff",    status: "Inactive" },
  { id: "4", firstName: "Emma",    lastName: "Walsh",   email: "e.walsh@atlan.eng",    role: "Staff",    status: "Active" },
  { id: "5", firstName: "Daniel",  lastName: "Osei",    email: "d.osei@atlan.eng",     role: "Customer", status: "Active" },
  { id: "6", firstName: "Priya",   lastName: "Sharma",  email: "p.sharma@atlan.eng",   role: "Manager",  status: "Active" },
];

const ROWS_PER_PAGE = 5;

const roleColor = (role: UserRow["role"]) =>
  role === "Admin"    ? { bgcolor: "#eff6ff", color: "#1d4ed8" }
  : role === "Manager"  ? { bgcolor: "#f0fdf4", color: "#15803d" }
  : role === "Staff"    ? { bgcolor: "#fefce8", color: "#b45309" }
  : { bgcolor: "#fdf4ff", color: "#7e22ce" };

const initials = (u: UserRow) =>
  `${u.firstName[0] ?? "?"}${u.lastName[0] ?? ""}`.toUpperCase();

const avatarColor = (id: string) => {
  const colors = ["#1d4ed8", "#15803d", "#b45309", "#7e22ce", "#0e7490", "#be123c"];
  const hash = id.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return colors[hash % colors.length];
};

type SnackbarState = { open: boolean; message: string; severity: "error" | "success" | "warning" | "info" };

export default function UserManagementListPage() {
  const navigate = useNavigate();

  const [users, setUsers] = useState<UserRow[]>(STATIC_USERS);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState<UserRow | null>(null);
  const [snackbar, setSnackbar] = useState<SnackbarState>({ open: false, message: "", severity: "info" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const showSnackbar = (message: string, severity: SnackbarState["severity"] = "success") =>
    setSnackbar({ open: true, message, severity });

  const filtered = useMemo(() =>
    users.filter((u) =>
      !search ||
      `${u.firstName} ${u.lastName}`.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      u.role.toLowerCase().includes(search.toLowerCase())
    ), [users, search]);

  const totalCount = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / ROWS_PER_PAGE));
  const safePage   = Math.min(page, totalPages - 1);
  const paginated  = filtered.slice(safePage * ROWS_PER_PAGE, (safePage + 1) * ROWS_PER_PAGE);

  const handleDelete = () => {
    if (!deleteTarget) return;
    setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id));
    showSnackbar(`"${deleteTarget.firstName} ${deleteTarget.lastName}" removed successfully.`);
    setDeleteTarget(null);
  };

  const toggleStatus = (id: string) => {
    setUsers((prev) =>
      prev.map((u) => u.id === id ? { ...u, status: u.status === "Active" ? "Inactive" : "Active" } : u)
    );
  };

  const activeCount = users.filter((u) => u.status === "Active").length;

  useEffect(() => {
    const loadUsers = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await getInternalUsers();
        const mappedUsers: UserRow[] = (response?.data ?? []).map((item: InternalUserItem) => {
          const firstName = item.profile?.first_name?.trim() || "";
          const lastName = item.profile?.last_name?.trim() || "";
          const role = (item.roles?.[0] || "ENGINEER").toLowerCase();

          return {
            id: item.id,
            firstName: firstName || item.email.split("@")[0],
            lastName: lastName || "",
            email: item.email,
            role: role === "admin" || role === "super_admin" ? "Admin" : role === "manager" ? "Manager" : role === "staff" ? "Staff" : "Customer",
            status: item.is_active ? "Active" : "Inactive",
          };
        });

        setUsers(mappedUsers.length > 0 ? mappedUsers : STATIC_USERS);
      } catch (err: any) {
        console.error("Failed to load internal users", err);
        setError(err?.message || "Unable to load users right now.");
        setUsers(STATIC_USERS);
      } finally {
        setLoading(false);
      }
    };

    loadUsers();
  }, []);

  return (
    <Stack spacing={2.5}>

      {/* Page heading */}
      <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ sm: "flex-start" }}
        justifyContent="space-between" gap={2}>
        <Box>
          <Typography variant="h5" fontWeight={700} mb={0.5}>User Management</Typography>
          <Typography variant="body2" color="text.secondary">
            Manage system access, assign roles, and monitor user activity across the platform.
          </Typography>
        </Box>
        {/* <Button variant="contained" color="primary"
          startIcon={<Icon icon="eva:person-add-outline" width={18} />}
          onClick={() => navigate(paths.dashboard.management.userManagement.create)}
          sx={{ fontWeight: 600, fontSize: "0.85rem", flexShrink: 0 }}>
          Add User
        </Button> */}
      </Stack>

      {/* Summary banner */}
      <Card sx={{ borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
        <CardContent sx={{ p: 2.5 }}>
          <Stack direction={{ xs: "column", sm: "row" }} alignItems="center" spacing={3}>
            <Box sx={{ width: 64, height: 64, borderRadius: 2, bgcolor: "#eff6ff",
              display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <Icon icon="eva:people-outline" width={32} color="#1a47b8" />
            </Box>
            <Box sx={{ flexGrow: 1 }}>
              <Typography variant="subtitle1" fontWeight={700} mb={0.25}>Active Personnel</Typography>
              <Typography variant="body2" color="text.secondary">
                All registered users with platform access and assigned roles.
              </Typography>
            </Box>
            <Stack direction="row" spacing={4} flexShrink={0}>
              <Box textAlign="center">
                <Typography variant="caption" fontWeight={700} color="text.secondary"
                  sx={{ textTransform: "uppercase", letterSpacing: "0.06em", display: "block" }}>
                  Registered
                </Typography>
                <Typography variant="h4" fontWeight={800} color="text.primary">
                  {users.length.toString().padStart(2, "0")}
                </Typography>
              </Box>
              <Box textAlign="center">
                <Typography variant="caption" fontWeight={700} color="text.secondary"
                  sx={{ textTransform: "uppercase", letterSpacing: "0.06em", display: "block" }}>
                  Active
                </Typography>
                <Typography variant="h4" fontWeight={800} color="primary.main">
                  {activeCount.toString().padStart(2, "0")}
                </Typography>
              </Box>
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      {error && (
        <Alert severity="warning" sx={{ borderRadius: 2 }}>
          {error}
        </Alert>
      )}

      {/* API error banner */}
      {error && (
        <Alert severity="warning" onClose={() => setError(null)}>
          {error} — showing cached data instead.
        </Alert>
      )}

      {/* Table card */}
      <Card sx={{ borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
        <CardContent sx={{ p: 0 }}>

          {/* Card header */}
          <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ sm: "center" }}
            justifyContent="space-between" gap={2} sx={{ px: 3, pt: 2.5, pb: 2 }}>
            <Box display="flex" alignItems="center" gap={1.5}>
              <Box sx={{ width: 32, height: 32, borderRadius: "50%", bgcolor: "#eff6ff",
                display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Icon icon="eva:people-outline" width={17} color="#1a47b8" />
              </Box>
              <Typography variant="caption" fontWeight={700} color="text.secondary"
                sx={{ textTransform: "uppercase", letterSpacing: "0.08em", fontSize: "0.7rem" }}>
                All Users
              </Typography>
            </Box>
            <TextField placeholder="Search by name, email or role..."
              value={search} size="small"
              onChange={(e) => { setSearch(e.target.value); setPage(0); }}
              sx={{ width: { xs: "100%", sm: 280 } }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Icon icon="eva:search-outline" width={16} color="#9ca3af" />
                  </InputAdornment>
                ),
              }} />
          </Stack>

          {/* Table */}
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow sx={{ bgcolor: "background.default" }}>
                  {[
                    { label: "User" },
                    { label: "Role" },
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
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={4}>
                      <Stack alignItems="center" spacing={1} sx={{ py: 6 }}>
                        <Icon icon="eva:loader-outline" width={28} color="#ccc" />
                        <Typography variant="subtitle2" color="text.secondary">Loading users...</Typography>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ) : paginated.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4}>
                      <Stack alignItems="center" spacing={1} sx={{ py: 6 }}>
                        <Icon icon="eva:people-outline" width={28} color="#ccc" />
                        <Typography variant="subtitle2" color="text.secondary">No users found</Typography>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ) : (
                  paginated.map((row) => (
                    <TableRow key={row.id} hover sx={{ "&:last-child td": { borderBottom: 0 } }}>

                      {/* User */}
                      <TableCell sx={{ py: 2 }}>
                        <Stack direction="row" spacing={1.5} alignItems="center">
                          <Avatar sx={{ width: 38, height: 38, fontSize: "0.8rem", fontWeight: 700,
                            bgcolor: avatarColor(row.id), flexShrink: 0 }}>
                            {initials(row)}
                          </Avatar>
                          <Box>
                            <Typography variant="subtitle2" fontWeight={700} lineHeight={1.3}>
                              {row.firstName} {row.lastName}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">{row.email}</Typography>
                          </Box>
                        </Stack>
                      </TableCell>

                      {/* Role */}
                      <TableCell sx={{ py: 2 }}>
                        <Chip label={row.role.toUpperCase()} size="small"
                          sx={{ fontWeight: 800, fontSize: "0.65rem", letterSpacing: "0.05em",
                            borderRadius: 1, height: 22, ...roleColor(row.role) }} />
                      </TableCell>

                      {/* Status */}
                      <TableCell sx={{ py: 2 }}>
                        <Stack direction="row" alignItems="center" spacing={0.75}>
                          <Box sx={{ width: 7, height: 7, borderRadius: "50%",
                            bgcolor: row.status === "Active" ? "#16a34a" : "#9ca3af" }} />
                          <Typography variant="body2" fontWeight={600}
                            color={row.status === "Active" ? "success.main" : "text.disabled"}>
                            {row.status}
                          </Typography>
                        </Stack>
                      </TableCell>

                      {/* Actions */}
                      <TableCell align="right" sx={{ py: 2 }}>
                        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                          <Tooltip title="Edit user">
                            <IconButton size="small"
                              onClick={() => navigate(`${paths.dashboard.management.userManagement.root}/${row.id}/edit`)}
                              sx={{ color: "text.secondary", "&:hover": { color: "primary.main", bgcolor: "action.hover" } }}>
                              <Edit2 size={15} />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title={row.status === "Active" ? "Deactivate" : "Activate"}>
                            <IconButton size="small" onClick={() => toggleStatus(row.id)}
                              sx={{ color: "text.secondary",
                                "&:hover": { color: row.status === "Active" ? "warning.main" : "success.main", bgcolor: "action.hover" } }}>
                              {row.status === "Active" ? <UserX size={15} /> : <UserCheck size={15} />}
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Remove user">
                            <IconButton size="small" onClick={() => setDeleteTarget(row)}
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

          {/* Pagination */}
          {totalCount > 0 && (
            <Stack direction={{ xs: "column", sm: "row" }} alignItems="center"
              justifyContent="space-between" sx={{ px: 3, py: 2, borderTop: "1px solid", borderColor: "divider" }}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}
                sx={{ textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Showing {safePage * ROWS_PER_PAGE + 1}–{Math.min((safePage + 1) * ROWS_PER_PAGE, totalCount)} of {totalCount} registered users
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
                    sx={{ minWidth: 36, width: 36, height: 32, fontSize: "0.78rem", fontWeight: 700,
                      borderColor: i === safePage ? "primary.main" : "divider", px: 0 }}>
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
          )}
        </CardContent>
      </Card>

      {/* Delete dialog */}
      <Dialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Remove User</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to remove <strong>{deleteTarget?.firstName} {deleteTarget?.lastName}</strong>? This will revoke their platform access.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <LoadingButton variant="contained" color="error" onClick={handleDelete}>Remove</LoadingButton>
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
