import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { useSearchParams } from 'react-router';
// @mui
import {
  Stack,
  IconButton,
  Typography,
  InputAdornment,
  Box,
  Link,
  Alert,
  Divider,
  Tooltip,
} from '@mui/material';
import { LoadingButton } from '@mui/lab';
// routes
import { paths } from '../../../routes/paths';
import { useRouter } from '../../../routes/hooks';
// auth
import { useAuthContext } from '../../../auth/hooks/useAuthContext';
import { loginValidationSchema } from '../../../auth/utils/validation.utils';
import { LoginCredentials } from '../../../auth/types/auth.types';
import { setSamlOAuthOrigin } from '../../../auth/utils/saml-oauth.utils';
// components
import { Icon } from '@iconify/react';
import { FormProvider, RHFTextField } from '../../../components/hook-form';
import AuthCard from '../../../components/auth/AuthCard';
import AuthAlert from '../../../components/auth/AuthAlert';
import SocialLoginButton from '../../../components/auth/SocialLoginButton';
// assets
import atlanLogo from '../../../assets/748483a182279f5d6cb61ab27945444fef7c4eab.png';

// ----------------------------------------------------------------------

export default function StaffLoginView() {
  const { staffLogin, error, clearError, loading } = useAuthContext();
  const router = useRouter();
  const [searchParams] = useSearchParams();

  const [showPassword, setShowPassword] = useState(false);
  const [o365Loading, setO365Loading] = useState(false);
  const [samlError, setSamlError] = useState<string | null>(null);

  const methods = useForm<LoginCredentials>({
    resolver: yupResolver(loginValidationSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const {
    handleSubmit,
    formState: { isSubmitting },
  } = methods;

  useEffect(() => {
    clearError();
    const samlErr = searchParams.get('samlError');
    if (samlErr) {
      setSamlError(samlErr);
    }
  }, [clearError, searchParams]);

  const onSubmit = handleSubmit(async (data) => {
    try {
      clearError();
      setSamlError(null);
      await staffLogin(data);
      router.push('/dashboard');
    } catch (error: any) {
      console.error('Staff login error:', error.message);
    }
  });

  const handleO365Login = () => {
    setSamlOAuthOrigin(paths.auth.staff.login);
    setO365Loading(true);
    window.location.href = `${import.meta.env.VITE_HOST_API}/saml/login`;
  };

  const renderHead = (
    <Stack spacing={2} sx={{ mb: 5, textAlign: 'center' }}>
      <Box display="flex" justifyContent="center" mb={2}>
        <img
          src={atlanLogo}
          alt="Atlan Stormwater"
          style={{ height: 48 }}
        />
      </Box>

      <Typography variant="h4" sx={{ fontWeight: 800, color: 'text.primary' }}>
        Staff Portal
      </Typography>

      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        Secure access for Atlan Stormwater team members
      </Typography>

      <Alert
        severity="info"
        icon={<Icon icon="eva:shield-outline" />}
        sx={{
          mt: 2,
          '& .MuiAlert-message': {
            fontSize: '0.875rem',
          },
        }}
      >
        This portal is restricted to authorized personnel only. All access attempts are monitored and logged.
      </Alert>
    </Stack>
  );

  const renderForm = (
    <Stack spacing={3}>
      <AuthAlert
        open={!!error}
        severity="error"
        message={error || ''}
        onClose={clearError}
      />

      <AuthAlert
        open={!!samlError}
        severity="error"
        message={samlError || ''}
        onClose={() => setSamlError(null)}
      />

      <SocialLoginButton
        provider="microsoft"
        loading={o365Loading}
        onClick={handleO365Login}
      />

      <Divider sx={{ my: 0.5 }}>
        <Typography variant="caption" sx={{ color: 'text.disabled', px: 1 }}>
          or sign in with email
        </Typography>
      </Divider>

      <RHFTextField
        name="email"
        label="Company Email"
        placeholder="name@atlanstormwater.com"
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
        type={showPassword ? 'text' : 'password'}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <Icon icon="eva:lock-outline" width={20} />
            </InputAdornment>
          ),
          endAdornment: (
            <InputAdornment position="end">
              <Tooltip title={showPassword ? 'Hide password' : 'Show password'}>
                <IconButton
                  onClick={() => setShowPassword(!showPassword)}
                  edge="end"
                  size="small"
                >
                  <Icon
                    icon={showPassword ? 'eva:eye-fill' : 'eva:eye-off-fill'}
                    width={20}
                  />
                </IconButton>
              </Tooltip>
            </InputAdornment>
          ),
        }}
      />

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
          fontSize: '1rem',
          fontWeight: 'bold',
          boxShadow: (theme) => `0 8px 16px 0 ${theme.palette.primary.main}4D`,
          '&:hover': {
            boxShadow: (theme) => `0 12px 20px 0 ${theme.palette.primary.main}60`,
          },
        }}
      >
        Access Portal
      </LoadingButton>

      <Box sx={{ mt: 3, textAlign: 'center' }}>
        <Typography variant="caption" sx={{ color: 'text.disabled', display: 'block', mb: 2 }}>
          Need help accessing your account?{' '}
          <Link
            href="mailto:support@atlanstormwater.com"
            sx={{
              color: 'primary.main',
              textDecoration: 'none',
              '&:hover': { textDecoration: 'underline' }
            }}
          >
            Contact IT Support
          </Link>
        </Typography>

        {/* <Link
          component="button"
          type="button"
          variant="subtitle2"
          onClick={() => router.push(paths.auth.customer.login)}
          sx={{
            color: 'text.secondary',
            textDecoration: 'none',
            '&:hover': {
              color: 'primary.main',
              textDecoration: 'underline'
            }
          }}
        >
          ← Back to Customer Login
        </Link> */}
      </Box>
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
