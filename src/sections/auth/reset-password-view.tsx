import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { useSearchParams } from 'react-router-dom';
import {
  Alert,
  Box,
  InputAdornment,
  IconButton,
  Link,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { LoadingButton } from '@mui/lab';
import { Icon } from '@iconify/react';
import { useRouter } from '../../routes/hooks';
import { useAuthContext } from '../../auth/hooks/useAuthContext';
import { resetPasswordValidationSchema } from '../../auth/utils/validation.utils';
import { FormProvider, RHFTextField } from '../../components/hook-form';
import PasswordStrengthIndicator from '../../components/auth/PasswordStrengthIndicator';
import atlanLogo from '../../assets/748483a182279f5d6cb61ab27945444fef7c4eab.png';

// ----------------------------------------------------------------------

interface ResetPasswordFormData {
  password: string;
  confirmPassword: string;
}

export default function ResetPasswordView() {
  const { resetPassword } = useAuthContext();
  const router = useRouter();
  const [searchParams] = useSearchParams();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const token =
    searchParams.get('token') ||
    searchParams.get('accessToken') ||
    searchParams.get('reset_token');

  const methods = useForm<ResetPasswordFormData>({
    resolver: yupResolver(resetPasswordValidationSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const { handleSubmit, watch, formState: { isSubmitting } } = methods;
  const watchedPassword = watch('password');

  useEffect(() => {
    if (!token) router.push('/');
  }, [token, router]);

  const onSubmit = handleSubmit(async (data) => {
    if (!token) return;
    try {
      setError(null);
      await resetPassword(token, data.password, data.confirmPassword);
      setIsSubmitted(true);
    } catch (err: any) {
      setError(err.message);
    }
  });

  if (!token) return null;

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%',
        px: { xs: 2, sm: 4, md: 5 },
        py: { xs: 4, md: 0 },
      }}
    >
      <Paper
        elevation={0}
        sx={{
          width: '100%',
          maxWidth: 440,
          p: { xs: 2.5, md: 3 },
          borderRadius: 3,
          border: '1px solid #e0e3ea',
          boxShadow: '0 4px 24px rgba(0,0,0,0.10)',
          bgcolor: '#ffffff',
        }}
      >
        {/* Logo — only on mobile (desktop shows in left panel) */}
        <Box display={{ xs: 'flex', md: 'none' }} justifyContent="center" mb={2.5}>
          <img src={atlanLogo} alt="Atlan Stormwater" style={{ height: 48, width: 'auto' }} />
        </Box>

        <Box mb={2.5}>
          <Typography variant="h4" fontWeight={700} fontSize="1.6rem" color="text.primary" mb={0.5}>
            {isSubmitted ? 'Password Updated!' : 'Set New Password'}
          </Typography>
          <Typography variant="body2" fontWeight={400} fontSize="0.875rem" color="text.secondary">
            {isSubmitted
              ? 'Your password has been successfully updated. You can now sign in with your new password.'
              : 'Please enter your new password below.'}
          </Typography>
        </Box>

        {isSubmitted ? (
          <Stack spacing={2.5} alignItems="center">
            <Box
              sx={{
                width: 72,
                height: 72,
                borderRadius: '50%',
                bgcolor: '#e8f5e9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon icon="mdi:check-circle-outline" width={36} color="#2e7d32" />
            </Box>

            <LoadingButton
              fullWidth
              variant="contained"
              onClick={() => router.push('/')}
              sx={{
                py: 1,
                bgcolor: '#1a47b8',
                borderRadius: 1.5,
                fontWeight: 600,
                fontSize: '0.875rem',
                textTransform: 'none',
                '&:hover': { bgcolor: '#0d35a0' },
              }}
            >
              Continue to Sign In
            </LoadingButton>
          </Stack>
        ) : (
          <FormProvider methods={methods} onSubmit={onSubmit}>
            <Stack spacing={2}>
              {error && (
                <Alert severity="error" onClose={() => setError(null)} sx={{ fontSize: '0.8rem' }}>
                  {error}
                </Alert>
              )}

              <Box>
                <Typography variant="body2" fontWeight={600} fontSize="0.8rem" mb={0.5} color="text.primary">
                  New Password
                </Typography>
                <RHFTextField
                  name="password"
                  placeholder="Create a strong password"
                  type={showPassword ? 'text' : 'password'}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Icon icon="mdi:lock-outline" width={18} color="#9e9e9e" />
                      </InputAdornment>
                    ),
                    endAdornment: (
                      <InputAdornment position="end">
                        <Tooltip title={showPassword ? 'Hide password' : 'Show password'}>
                          <IconButton onClick={() => setShowPassword(!showPassword)} edge="end" size="small">
                            <Icon icon={showPassword ? 'eva:eye-fill' : 'eva:eye-off-fill'} width={18} />
                          </IconButton>
                        </Tooltip>
                      </InputAdornment>
                    ),
                  }}
                  sx={{
                    '& .MuiOutlinedInput-root': { borderRadius: 1.5, fontSize: '0.875rem' },
                    '& .MuiInputBase-input': { py: '8px' },
                  }}
                />
                <PasswordStrengthIndicator password={watchedPassword} />
              </Box>

              <Box>
                <Typography variant="body2" fontWeight={600} fontSize="0.8rem" mb={0.5} color="text.primary">
                  Confirm New Password
                </Typography>
                <RHFTextField
                  name="confirmPassword"
                  placeholder="Confirm your password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Icon icon="mdi:lock-outline" width={18} color="#9e9e9e" />
                      </InputAdornment>
                    ),
                    endAdornment: (
                      <InputAdornment position="end">
                        <Tooltip title={showConfirmPassword ? 'Hide password' : 'Show password'}>
                          <IconButton onClick={() => setShowConfirmPassword(!showConfirmPassword)} edge="end" size="small">
                            <Icon icon={showConfirmPassword ? 'eva:eye-fill' : 'eva:eye-off-fill'} width={18} />
                          </IconButton>
                        </Tooltip>
                      </InputAdornment>
                    ),
                  }}
                  sx={{
                    '& .MuiOutlinedInput-root': { borderRadius: 1.5, fontSize: '0.875rem' },
                    '& .MuiInputBase-input': { py: '8px' },
                  }}
                />
              </Box>

              <LoadingButton
                fullWidth
                type="submit"
                variant="contained"
                size="large"
                loading={isSubmitting}
                sx={{
                  py: 1,
                  bgcolor: '#1a47b8',
                  borderRadius: 1.5,
                  fontWeight: 600,
                  fontSize: '0.875rem',
                  textTransform: 'none',
                  '&:hover': { bgcolor: '#0d35a0' },
                }}
              >
                Update Password
              </LoadingButton>

              <Link
                component="button"
                type="button"
                variant="body2"
                underline="hover"
                onClick={() => router.push('/')}
                sx={{ color: '#1a47b8', fontWeight: 500, alignSelf: 'center' }}
              >
                Back to Sign In
              </Link>
            </Stack>
          </FormProvider>
        )}

        <Typography variant="body2" color="text.secondary" textAlign="center" mt={2}>
          Need help?{' '}
          <Link href="mailto:support@atlanstormwater.com.au" underline="hover" sx={{ color: '#1a47b8', fontWeight: 500 }}>
            Contact Support
          </Link>
        </Typography>
      </Paper>
    </Box>
  );
}
