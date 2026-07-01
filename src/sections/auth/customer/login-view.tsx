import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useSearchParams } from "react-router-dom";
// @mui
import {
  Stack,
  IconButton,
  Typography,
  InputAdornment,
  Box,
  Link,
  Divider,
  Tooltip,
} from "@mui/material";
import { LoadingButton } from "@mui/lab";
// routes
import { paths } from "../../../routes/paths";
import { useRouter } from "../../../routes/hooks";
// auth
import { useAuthContext } from "../../../auth/hooks/useAuthContext";
import { loginValidationSchema } from "../../../auth/utils/validation.utils";
import { LoginCredentials } from "../../../auth/types/auth.types";
import { setGoogleOAuthOrigin } from "../../../auth/utils/google-oauth.utils";
import { useGoogleAuthError } from "../../../auth/hooks/useGoogleAuthError";
// components
import { Icon } from "@iconify/react";
import {
  FormProvider,
  RHFTextField,
} from "../../../components/hook-form";
import AuthCard from "../../../components/auth/AuthCard";
import AuthAlert from "../../../components/auth/AuthAlert";
import SocialLoginButton from "../../../components/auth/SocialLoginButton";
// assets
import atlanLogo from "../../../assets/748483a182279f5d6cb61ab27945444fef7c4eab.png";

// ----------------------------------------------------------------------

export default function CustomerLoginView() {
  const { login, error, clearError, loading } = useAuthContext();
  const router = useRouter();
  const [searchParams] = useSearchParams();

  const [showPassword, setShowPassword] = useState(false);
  const [socialLoading, setSocialLoading] = useState<string | null>(null);

  const returnTo = searchParams.get("returnTo") || "/dashboard";

  const methods = useForm<LoginCredentials>({
    resolver: yupResolver(loginValidationSchema),
    defaultValues: {
      email: "",
      password: "",
      // rememberMe: false, // Commented out - not supported by third-party API
    },
  });

  const {
    handleSubmit,
    formState: { isSubmitting },
  } = methods;

  // Clear error when component mounts or form changes
  useEffect(() => {
    clearError();
  }, [clearError]);

  const onSubmit = handleSubmit(async (data) => {
    try {
      clearError();
      await login(data);
      router.push(returnTo);
    } catch (error: any) {
      // Error is already handled in the auth context
      console.error("Login error:", error.message);
    }
  });

  useGoogleAuthError();

  const handleSocialLogin = (provider: string) => {
    if (provider === "google") {
      setSocialLoading("google");
      setGoogleOAuthOrigin(paths.auth.customer.login);
      window.location.href = `${import.meta.env.VITE_HOST_API}/google/login`;
    }
  };

  const renderHead = (
    <Stack spacing={2} sx={{ mb: 5, textAlign: "center" }}>
      <Box display="flex" justifyContent="center" mb={2}>
        <img src={atlanLogo} alt="Atlan Stormwater" style={{ height: 48 }} />
      </Box>

      <Typography variant="h4" sx={{ fontWeight: 800, color: "text.primary" }}>
        Welcome back
      </Typography>

      <Typography variant="body2" sx={{ color: "text.secondary" }}>
        Sign in to your Atlan account to continue
      </Typography>

      <Stack direction="row" spacing={0.5} justifyContent="center">
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          New to Atlan?
        </Typography>
        <Link
          component="button"
          type="button"
          onClick={() => router.push(paths.auth.customer.register)}
          variant="subtitle2"
          sx={{
            color: "primary.main",
            textDecoration: "none",
            "&:hover": { textDecoration: "underline" },
          }}
        >
          Create an account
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

      <RHFTextField
        name="email"
        label="Email address"
        placeholder="name@example.com"
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <Icon icon="eva:email-outline" width={20} />
            </InputAdornment>
          ),
        }}
      />

      <RHFTextField
        name="password"
        label="Password"
        placeholder="Enter your password"
        type={showPassword ? "text" : "password"}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <Icon icon="eva:lock-outline" width={20} />
            </InputAdornment>
          ),
          endAdornment: (
            <InputAdornment position="end">
              <Tooltip title={showPassword ? "Hide password" : "Show password"}>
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

      <Stack
        direction="row"
        alignItems="center"
        justifyContent="flex-end"
        sx={{ my: 2 }}
      >
        {/* Remember me checkbox commented out - not supported by third-party API */}
        {/* <RHFCheckbox name="rememberMe" label="Remember me" /> */}

        <Link
          component="button"
          type="button"
          onClick={() => router.push(paths.auth.forgotPassword)}
          variant="body2"
          sx={{
            color: "text.secondary",
            textDecoration: "none",
            "&:hover": {
              color: "primary.main",
              textDecoration: "underline",
            },
          }}
        >
          Forgot password?
        </Link>
      </Stack>

      <LoadingButton
        fullWidth
        color="primary"
        size="large"
        type="submit"
        variant="contained"
        loading={isSubmitting || loading}
        startIcon={<Icon icon="eva:log-in-outline" width={20} />}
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
        Sign In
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
        />
      </Stack>

      {/* <Box sx={{ mt: 3, textAlign: "center" }}>
        <Typography
          variant="caption"
          sx={{ color: "text.disabled", display: "block", mb: 2 }}
        >
          Staff member?
          <Link
            component="button"
            type="button"
            onClick={() => router.push(paths.auth.staff.login)}
            variant="caption"
            sx={{
              ml: 0.5,
              color: "primary.main",
              textDecoration: "none",
              "&:hover": { textDecoration: "underline" },
            }}
          >
            Access Staff Portal
          </Link>
        </Typography>
      </Box> */}
    </Stack>
  );

  return (
    <AuthCard>
      <FormProvider methods={methods} onSubmit={onSubmit}>
        {renderHead}
        {renderForm}
      </FormProvider>
    </AuthCard>
  );
}
