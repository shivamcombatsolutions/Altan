import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import {
  Alert,
  Avatar,
  Box,
  Card,
  CardContent,
  MenuItem,
  Snackbar,
  Stack,
  Typography,
} from "@mui/material";
import { LoadingButton } from "@mui/lab";
import { ChevronLeft } from "lucide-react";
import { Icon } from "@iconify/react";
import { FormProvider, RHFTextField } from "../../components/hook-form";
import { paths } from "../../routes/paths";
import { STATIC_USERS, UserRow } from "./List";

const schema = yup.object({
  firstName: yup.string().trim().required("First name is required.").max(50),
  lastName:  yup.string().trim().required("Last name is required.").max(50),
  email:     yup.string().email("Enter a valid email address.").required("Email is required."),
  role:      yup.string().oneOf(["Admin", "Manager", "Staff", "Customer"]).required("Role is required."),
  status:    yup.string().oneOf(["Active", "Inactive"]).required("Status is required."),
});

type FormValues = {
  firstName: string;
  lastName:  string;
  email:     string;
  role:      "Admin" | "Manager" | "Staff" | "Customer";
  status:    "Active" | "Inactive";
};

const ROLE_OPTIONS    = ["Admin", "Manager", "Staff", "Customer"];
const STATUS_OPTIONS  = [{ value: "Active", label: "Active" }, { value: "Inactive", label: "Inactive" }];

const avatarColor = (name: string) => {
  const colors = ["#1d4ed8", "#15803d", "#b45309", "#7e22ce", "#0e7490", "#be123c"];
  return colors[(name.charCodeAt(0) || 0) % colors.length];
};

const labelSx = {
  textTransform: "uppercase" as const,
  letterSpacing: "0.06em",
  display: "block",
  mb: 0.75,
};

type SnackbarState = { open: boolean; message: string; severity: "error" | "success" };

export default function UserManagementAddAndUpdatePage() {
  const navigate = useNavigate();
  const { id }   = useParams<{ id: string }>();
  const isEdit   = Boolean(id);

  const [snackbar, setSnackbar] = useState<SnackbarState>({ open: false, message: "", severity: "success" });
  const [existing, setExisting] = useState<UserRow | null>(null);

  const methods = useForm<FormValues>({
    resolver: yupResolver(schema) as any,
    mode: "onChange",
    defaultValues: { firstName: "", lastName: "", email: "", role: "Staff", status: "Active" },
  });

  const { handleSubmit, reset, watch, formState: { isSubmitting, isValid } } = methods;

  useEffect(() => {
    if (isEdit && id) {
      const found = STATIC_USERS.find((u) => u.id === id);
      if (found) {
        setExisting(found);
        reset({ firstName: found.firstName, lastName: found.lastName,
          email: found.email, role: found.role, status: found.status });
      }
    }
  }, [id, isEdit, reset]);

  const firstName = watch("firstName");
  const lastName  = watch("lastName");
  const initials  = `${firstName?.[0] ?? ""}${lastName?.[0] ?? ""}`.toUpperCase() || "?";

  const onSubmit = async (_values: FormValues) => {
    await new Promise((resolve) => setTimeout(resolve, 600));
    setSnackbar({
      open: true,
      message: isEdit ? "User updated successfully." : "User added successfully.",
      severity: "success",
    });
    setTimeout(() => navigate(paths.dashboard.management.userManagement.list), 1200);
  };

  return (
    <Stack spacing={2.5}>

      {/* Page heading */}
      <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ sm: "flex-start" }}
        justifyContent="space-between" gap={2}>
        <Box>
          <Typography variant="h5" fontWeight={700} mb={0.5}>
            {isEdit ? `Edit: ${existing ? `${existing.firstName} ${existing.lastName}` : "User"}` : "Add User"}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {isEdit ? "Update this user's details and platform access." : "Add a new user and assign their role and access level."}
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5} alignItems="center" flexShrink={0}>
          <LoadingButton variant="outlined" color="inherit"
            startIcon={<ChevronLeft size={18} />}
            onClick={() => navigate(paths.dashboard.management.userManagement.list)}>
            Back
          </LoadingButton>
          <LoadingButton variant="contained" color="primary"
            loading={isSubmitting} disabled={!isValid}
            onClick={handleSubmit(onSubmit)}
            startIcon={<Icon icon="eva:save-outline" width={18} />}>
            {isEdit ? "Save Changes" : "Add User"}
          </LoadingButton>
        </Stack>
      </Stack>

      <FormProvider methods={methods} onSubmit={handleSubmit(onSubmit)}>
        <Card sx={{ borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
          <CardContent sx={{ p: { xs: 2, md: 3 } }}>
            <Stack spacing={3}>

              {/* Section header */}
              <Stack direction="row" alignItems="center" spacing={1.5}
                sx={{ pb: 2, borderBottom: "1px solid", borderColor: "divider" }}>
                {/* <Box sx={{ width: 36, height: 36, borderRadius: "50%", border: "2px solid",
                  borderColor: "primary.main", display: "flex", alignItems: "center",
                  justifyContent: "center", flexShrink: 0 }}>
                  <Icon icon="eva:person-outline" width={18} color="#1a47b8" />
                </Box> */}
                <Box>
                  <Typography variant="subtitle2" fontWeight={700}
                    sx={{ textTransform: "uppercase", letterSpacing: "0.06em" }}>
                    User Information
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Fill in all fields to create a new platform user.
                  </Typography>
                </Box>
              </Stack>

              {/* Fields — 2 per row */}
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2.5 }}>

                <Box>
                  <Typography variant="caption" fontWeight={700} color="text.secondary" sx={labelSx}>
                    First Name *
                  </Typography>
                  <RHFTextField name="firstName" placeholder="e.g. Julian" fullWidth />
                </Box>

                <Box>
                  <Typography variant="caption" fontWeight={700} color="text.secondary" sx={labelSx}>
                    Last Name *
                  </Typography>
                  <RHFTextField name="lastName" placeholder="e.g. Danvers" fullWidth />
                </Box>

                <Box>
                  <Typography variant="caption" fontWeight={700} color="text.secondary" sx={labelSx}>
                    Email Address *
                  </Typography>
                  <RHFTextField name="email" type="email" placeholder="e.g. j.danvers@atlan.eng" fullWidth />
                </Box>

                <Box>
                  <Typography variant="caption" fontWeight={700} color="text.secondary" sx={labelSx}>
                    Role *
                  </Typography>
                  <RHFTextField name="role" select fullWidth>
                    {ROLE_OPTIONS.map((opt) => (
                      <MenuItem key={opt} value={opt}>{opt}</MenuItem>
                    ))}
                  </RHFTextField>
                </Box>

                <Box>
                  <Typography variant="caption" fontWeight={700} color="text.secondary" sx={labelSx}>
                    Status *
                  </Typography>
                  <RHFTextField name="status" select fullWidth>
                    {STATUS_OPTIONS.map((opt) => (
                      <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                    ))}
                  </RHFTextField>
                </Box>

              </Box>

            </Stack>
          </CardContent>
        </Card>
      </FormProvider>

      <Snackbar open={snackbar.open} autoHideDuration={3000}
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
