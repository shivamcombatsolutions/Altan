import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
// @mui
import {
  Link,
  Stack,
  IconButton,
  Typography,
  InputAdornment,
  Box,
  Divider,
  Tooltip,
  Grid,
} from "@mui/material";
import type { TextFieldProps } from "@mui/material/TextField";
import { LoadingButton } from "@mui/lab";
// routes
import { paths } from "../../../routes/paths";
import { useRouter } from "../../../routes/hooks";
// auth
import { useAuthContext } from "../../../auth/hooks/useAuthContext";
import { registerValidationSchema } from "../../../auth/utils/validation.utils";
import { RegisterCredentials } from "../../../auth/types/auth.types";
import { setGoogleOAuthOrigin } from "../../../auth/utils/google-oauth.utils";
import { useGoogleAuthError } from "../../../auth/hooks/useGoogleAuthError";
// components
import { Icon } from "@iconify/react";
import {
  FormProvider,
  RHFTextField,
  RHFCheckbox,
} from "../../../components/hook-form";
import AuthCard from "../../../components/auth/AuthCard";
import AuthAlert from "../../../components/auth/AuthAlert";
import SocialLoginButton from "../../../components/auth/SocialLoginButton";
import PasswordStrengthIndicator from "../../../components/auth/PasswordStrengthIndicator";
// assets
import atlanLogo from "../../../assets/748483a182279f5d6cb61ab27945444fef7c4eab.png";

// ----------------------------------------------------------------------

const handlePhoneInput: TextFieldProps["onInput"] = (event) => {
  const input = event.target as HTMLInputElement;
  input.value = input.value.replace(/[^0-9]/g, "");
};

export default function CustomerRegisterView() {
  const { register, error, clearError, loading } = useAuthContext();
  const router = useRouter();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [socialLoading, setSocialLoading] = useState<string | null>(null);

  const methods = useForm<RegisterCredentials>({
    resolver: yupResolver(registerValidationSchema),
    defaultValues: {
      full_name: "",
      company_name: "",
      company_email: "",
      company_phone: "",
      company_address: "",
      personal_phone: "",
      email: "",
      password: "",
      confirm_password: "",
      terms_accepted: false,
    },
  });

  const {
    handleSubmit,
    watch,
    formState: { isSubmitting },
  } = methods;

  const watchedPassword = watch("password");

  // Clear error when component mounts or form changes
  useEffect(() => {
    clearError();
  }, [clearError]);

  const onSubmit = handleSubmit(async (data) => {
    try {
      clearError();
      await register(data);
      router.push(paths.auth.customer.login);
    } catch (error: any) {
      console.error("Register error:", error);
    }
  });

  useGoogleAuthError();

  const handleSocialLogin = (provider: string) => {
    if (provider === "google") {
      setSocialLoading("google");
      setGoogleOAuthOrigin(paths.auth.customer.register);
      window.location.href = `${import.meta.env.VITE_HOST_API}/google/login`;
    }
  };

  const renderHead = (
    <Stack spacing={2} sx={{ textAlign: "center" }}>
      <Box display="flex" justifyContent="center" mb={2}>
        <img src={atlanLogo} alt="Atlan Stormwater" style={{ height: 48 }} />
      </Box>

      <Typography variant="h4" sx={{ fontWeight: 800, color: "text.primary" }}>
        Create your account
      </Typography>

      <Typography variant="body2" sx={{ color: "text.secondary" }}>
        Join Atlan to access advanced stormwater management tools
      </Typography>

      <Stack direction="row" spacing={0.5} justifyContent="center">
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          Already have an account?
        </Typography>
        <Link
          component="button"
          type="button"
          onClick={() => router.push(paths.auth.customer.login)}
          variant="subtitle2"
          sx={{
            color: "primary.main",
            textDecoration: "none",
            "&:hover": { textDecoration: "underline" },
          }}
        >
          Sign in
        </Link>
      </Stack>
    </Stack>
  );

  const renderForm = (
    <Stack spacing={3}>
      <AuthAlert
        open={!!error}
        severity="error"
        message={error || ""}
        onClose={clearError}
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <RHFTextField
            name="full_name"
            label="Full name"
            placeholder="Enter your full name"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Icon icon="eva:person-outline" width={20} />
                </InputAdornment>
              ),
            }}
          />
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <RHFTextField
            name="company_name"
            label="Company name"
            placeholder="Enter your company name"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Icon icon="eva:briefcase-outline" width={20} />
                </InputAdornment>
              ),
            }}
          />
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <RHFTextField
            name="email"
            label="Email address"
            placeholder="Enter your email address"
            type="email"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Icon icon="eva:email-outline" width={20} />
                </InputAdornment>
              ),
            }}
          />
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <RHFTextField
            name="company_email"
            label="Company email"
            placeholder="Enter your company email"
            type="email"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Icon icon="eva:email-outline" width={20} />
                </InputAdornment>
              ),
            }}
          />
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <RHFTextField
            name="company_phone"
            label="Company phone"
            placeholder="Enter your company phone number"
            onInput={handlePhoneInput}
            inputProps={{
              inputMode: "numeric",
              pattern: "[0-9]*",
              maxLength: 10,
            }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Icon icon="eva:phone-outline" width={20} />
                </InputAdornment>
              ),
            }}
          />
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <RHFTextField
            name="personal_phone"
            label="Personal phone"
            placeholder="Enter your personal phone number"
            onInput={handlePhoneInput}
            inputProps={{
              inputMode: "numeric",
              pattern: "[0-9]*",
              maxLength: 10,
            }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Icon icon="eva:phone-call-outline" width={20} />
                </InputAdornment>
              ),
            }}
          />
        </Grid>

        <Grid size={{ xs: 12 }}>
          <RHFTextField
            name="company_address"
            label="Company address"
            placeholder="Enter your company address"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Icon icon="eva:pin-outline" width={20} />
                </InputAdornment>
              ),
            }}
          />
        </Grid>
      </Grid>

      <Box>
        <RHFTextField
          name="password"
          label="Password"
          placeholder="Create a strong password"
          type={showPassword ? "text" : "password"}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Icon icon="eva:lock-outline" width={20} />
              </InputAdornment>
            ),
            endAdornment: (
              <InputAdornment position="end">
                <Tooltip
                  title={showPassword ? "Hide password" : "Show password"}
                >
                  <IconButton
                    onClick={() => setShowPassword(!showPassword)}
                    edge="end"
                    size="small"
                  >
                    <Icon
                      icon={showPassword ? "eva:eye-fill" : "eva:eye-off-fill"}
                      width={20}
                    />
                  </IconButton>
                </Tooltip>
              </InputAdornment>
            ),
          }}
        />
        <PasswordStrengthIndicator password={watchedPassword} />
      </Box>

      <RHFTextField
        name="confirm_password"
        label="Confirm password"
        placeholder="Confirm your password"
        type={showConfirmPassword ? "text" : "password"}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <Icon icon="eva:lock-outline" width={20} />
            </InputAdornment>
          ),
          endAdornment: (
            <InputAdornment position="end">
              <Tooltip
                title={showConfirmPassword ? "Hide password" : "Show password"}
              >
                <IconButton
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  edge="end"
                  size="small"
                >
                  <Icon
                    icon={
                      showConfirmPassword ? "eva:eye-fill" : "eva:eye-off-fill"
                    }
                    width={20}
                  />
                </IconButton>
              </Tooltip>
            </InputAdornment>
          ),
        }}
      />

      <RHFCheckbox
        name="terms_accepted"
        label={
          <Typography variant="body2" color="text.secondary">
            I agree to the{" "}
            <Link
              href="/terms"
              target="_blank"
              sx={{
                color: "primary.main",
                textDecoration: "none",
                "&:hover": { textDecoration: "underline" },
              }}
            >
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link
              href="/privacy"
              target="_blank"
              sx={{
                color: "primary.main",
                textDecoration: "none",
                "&:hover": { textDecoration: "underline" },
              }}
            >
              Privacy Policy
            </Link>
          </Typography>
        }
      />

      <LoadingButton
        fullWidth
        color="primary"
        size="large"
        type="submit"
        variant="contained"
        loading={isSubmitting || loading}
        startIcon={<Icon icon="eva:person-add-outline" width={20} />}
        sx={{
          py: 1.5,
          fontSize: "1rem",
          fontWeight: "bold",
          boxShadow: (theme) => `0 8px 16px 0 ${theme.palette.primary.main}4D`,
          "&:hover": {
            boxShadow: (theme) =>
              `0 12px 20px 0 ${theme.palette.primary.main}60`,
          },
        }}
      >
        Create Account
      </LoadingButton>

      <Divider sx={{ my: 3 }}>
        <Typography variant="body2" sx={{ color: "text.disabled" }}>
          OR
        </Typography>
      </Divider>

      <Stack spacing={2}>
        <SocialLoginButton
          provider="google"
          loading={socialLoading === "google"}
          onClick={() => handleSocialLogin("google")}
        >
          Sign up with Google
        </SocialLoginButton>
      </Stack>

      <Box sx={{ mt: 3, textAlign: "center" }}>
        <Typography variant="caption" sx={{ color: "text.disabled" }}>
          By creating an account, you agree to our data processing practices as
          outlined in our Privacy Policy.
        </Typography>
      </Box>
    </Stack>
  );

  return (
    <AuthCard maxWidth={760} sx={{ mx: 'auto' }}>
      <FormProvider methods={methods} onSubmit={onSubmit}>
        {renderHead}
        {renderForm}
      </FormProvider>
    </AuthCard>
  );
}
