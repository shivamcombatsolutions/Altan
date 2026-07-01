import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import {
  Alert,
  Box,
  Card,
  CardContent,
  IconButton,
  InputAdornment,
  Link,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import type { TextFieldProps } from "@mui/material/TextField";
import { LoadingButton } from "@mui/lab";
import { ChevronLeft } from "lucide-react";
import { Icon } from "@iconify/react";
import { useNavigate } from "react-router";
import { FormProvider, RHFCheckbox, RHFTextField } from "../../components/hook-form";
import PasswordStrengthIndicator from "../../components/auth/PasswordStrengthIndicator";
import { registerValidationSchema } from "../../auth/utils/validation.utils";
import { RegisterCredentials } from "../../auth/types/auth.types";
import { createCustomerByStaff } from "../../api/customers";
import { paths } from "../../routes/paths";
import { getApiErrorMessage } from "../../utils/api-error";

// ── unchanged helpers ────────────────────────────────────────────────────────

const handlePhoneInput: TextFieldProps["onInput"] = (event) => {
  const input = event.target as HTMLInputElement;
  input.value = input.value.replace(/[^0-9]/g, "");
};

const labelSx = {
  textTransform: "uppercase" as const,
  letterSpacing: "0.06em",
  display: "block",
  mb: 0.75,
};

// ── Component ────────────────────────────────────────────────────────────────

export default function CustomerCreateView() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── form (all unchanged) ──
  const methods = useForm<RegisterCredentials>({
    resolver: yupResolver(registerValidationSchema),
    defaultValues: {
      full_name: "", company_name: "", company_email: "", company_phone: "",
      company_address: "", personal_phone: "", email: "", password: "",
      confirm_password: "", terms_accepted: true,
    },
  });

  const { handleSubmit, watch, formState: { isSubmitting } } = methods;
  const watchedPassword    = watch("password");
  const watchedEmail       = watch("email");
  const watchedCompanyName = watch("company_name");

  useEffect(() => { setError(null); }, [watchedEmail, watchedCompanyName]);

  // ── submit (unchanged) ──
  const onSubmit = handleSubmit(async (formValues) => {
    try {
      setError(null);
      await createCustomerByStaff(formValues);
      navigate(paths.dashboard.management.customers.list, {
        state: { successMessage: `Customer ${formValues.full_name} created successfully.` },
      });
    } catch (submitError: any) {
      setError(getApiErrorMessage(submitError, "Unable to create customer right now."));
    }
  });

  return (
    <Stack spacing={2.5}>

      {/* Page heading */}
      <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ sm: "flex-start" }}
        justifyContent="space-between" gap={2}>
        <Box>
          <Typography variant="h5" fontWeight={700} mb={0.5}>Create Customer</Typography>
          <Typography variant="body2" color="text.secondary">
            Create a customer account on behalf of your client and capture their company details in one step.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5} alignItems="center" flexShrink={0}>
          <LoadingButton variant="outlined" color="inherit"
            startIcon={<ChevronLeft size={18} />}
            onClick={() => navigate(paths.dashboard.management.customers.list)}>
            Back
          </LoadingButton>
          <LoadingButton variant="contained" color="primary"
            loading={isSubmitting}
            onClick={onSubmit}
            startIcon={<Icon icon="eva:person-add-outline" width={18} />}>
            Create Customer
          </LoadingButton>
        </Stack>
      </Stack>

      <FormProvider methods={methods} onSubmit={onSubmit}>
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
                    Customer Details
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    These details will be used to create the customer login and company profile.
                  </Typography>
                </Box>
              </Stack>

              {error && <Alert severity="error">{error}</Alert>}

              {/* 2-column grid */}
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2.5 }}>

                <Box>
                  <Typography variant="caption" fontWeight={700} color="text.secondary" sx={labelSx}>
                    Full Name *
                  </Typography>
                  <RHFTextField name="full_name" placeholder="Enter full name" fullWidth />
                </Box>

                <Box>
                  <Typography variant="caption" fontWeight={700} color="text.secondary" sx={labelSx}>
                    Email Address *
                  </Typography>
                  <RHFTextField name="email" placeholder="Enter email address" fullWidth />
                </Box>

                <Box>
                  <Typography variant="caption" fontWeight={700} color="text.secondary" sx={labelSx}>
                    Company Name *
                  </Typography>
                  <RHFTextField name="company_name" placeholder="Enter company name" fullWidth />
                </Box>

                <Box>
                  <Typography variant="caption" fontWeight={700} color="text.secondary" sx={labelSx}>
                    Company Email *
                  </Typography>
                  <RHFTextField name="company_email" placeholder="Enter company email" fullWidth />
                </Box>

                <Box>
                  <Typography variant="caption" fontWeight={700} color="text.secondary" sx={labelSx}>
                    Company Phone *
                  </Typography>
                  <RHFTextField name="company_phone" placeholder="10-digit number"
                    onInput={handlePhoneInput}
                    inputProps={{ inputMode: "numeric", pattern: "[0-9]*", maxLength: 10 }}
                    fullWidth />
                </Box>

                <Box>
                  <Typography variant="caption" fontWeight={700} color="text.secondary" sx={labelSx}>
                    Personal Phone *
                  </Typography>
                  <RHFTextField name="personal_phone" placeholder="10-digit number"
                    onInput={handlePhoneInput}
                    inputProps={{ inputMode: "numeric", pattern: "[0-9]*", maxLength: 10 }}
                    fullWidth />
                </Box>

                {/* Company Address — full width */}
                <Box sx={{ gridColumn: { sm: "1 / -1" } }}>
                  <Typography variant="caption" fontWeight={700} color="text.secondary" sx={labelSx}>
                    Company Address *
                  </Typography>
                  <RHFTextField name="company_address" placeholder="Enter company address"
                    multiline minRows={2} fullWidth />
                </Box>

                {/* Password */}
                <Box>
                  <Typography variant="caption" fontWeight={700} color="text.secondary" sx={labelSx}>
                    Password *
                  </Typography>
                  <RHFTextField name="password" placeholder="Enter password"
                    type={showPassword ? "text" : "password"}
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">
                          <Tooltip title={showPassword ? "Hide" : "Show"}>
                            <IconButton onClick={() => setShowPassword((p) => !p)} edge="end" size="small">
                              <Icon icon={showPassword ? "eva:eye-fill" : "eva:eye-off-fill"} width={18} />
                            </IconButton>
                          </Tooltip>
                        </InputAdornment>
                      ),
                    }}
                    fullWidth />
                  <PasswordStrengthIndicator password={watchedPassword} />
                </Box>

                {/* Confirm Password */}
                <Box>
                  <Typography variant="caption" fontWeight={700} color="text.secondary" sx={labelSx}>
                    Confirm Password *
                  </Typography>
                  <RHFTextField name="confirm_password" placeholder="Confirm password"
                    type={showConfirmPassword ? "text" : "password"}
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">
                          <Tooltip title={showConfirmPassword ? "Hide" : "Show"}>
                            <IconButton onClick={() => setShowConfirmPassword((p) => !p)} edge="end" size="small">
                              <Icon icon={showConfirmPassword ? "eva:eye-fill" : "eva:eye-off-fill"} width={18} />
                            </IconButton>
                          </Tooltip>
                        </InputAdornment>
                      ),
                    }}
                    fullWidth />
                </Box>

              </Box>

              {/* Terms */}
              <RHFCheckbox name="terms_accepted" label={
                <Typography variant="body2" color="text.secondary">
                  I confirm the customer has accepted the{" "}
                  <Link href="/terms" target="_blank" sx={{ textDecoration: "none" }}>Terms of Service</Link>
                  {" "}and{" "}
                  <Link href="/privacy" target="_blank" sx={{ textDecoration: "none" }}>Privacy Policy</Link>.
                </Typography>
              } />

            </Stack>
          </CardContent>
        </Card>
      </FormProvider>
    </Stack>
  );
}
