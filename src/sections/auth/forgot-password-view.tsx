// import { useState } from 'react';
// import { useForm } from 'react-hook-form';
// import { yupResolver } from '@hookform/resolvers/yup';
// // @mui
// import {
//   Stack,
//   Typography,
//   InputAdornment,
//   Box,
//   Link,
// } from '@mui/material';
// import {LoadingButton} from '@mui/lab';
// // routes
// import { paths } from '../../routes/paths';
// import { useRouter } from '../../routes/hooks';
// // auth
// import { useAuthContext } from '../../auth/hooks/useAuthContext';
// import { forgotPasswordValidationSchema } from '../../auth/utils/validation.utils';
// // components
// import { Icon } from '@iconify/react';
// import { FormProvider, RHFTextField } from '../../components/hook-form';
// import AuthCard from '../../components/auth/AuthCard';
// import AuthAlert from '../../components/auth/AuthAlert';
// // assets
// import atlanLogo from '../../assets/748483a182279f5d6cb61ab27945444fef7c4eab.png';

// // ----------------------------------------------------------------------

// interface ForgotPasswordFormData {
//   email: string;
// }

// export default function ForgotPasswordView() {
//   const { forgotPassword } = useAuthContext();
//   const router = useRouter();
  
//   const [isSubmitted, setIsSubmitted] = useState(false);
//   const [error, setError] = useState<string | null>(null);

//   const methods = useForm<ForgotPasswordFormData>({
//     resolver: yupResolver(forgotPasswordValidationSchema),
//     defaultValues: {
//       email: '',
//     },
//   });

//   const {
//     handleSubmit,
//     formState: { isSubmitting },
//     getValues,
//   } = methods;

//   const onSubmit = handleSubmit(async (data) => {
//     try {
//       setError(null);
//       await forgotPassword(data.email);
//       setIsSubmitted(true);
//     } catch (error: any) {
//       setError(error.message);
//     }
//   });

//   const renderHead = (
//     <Stack spacing={2} sx={{ mb: 5, textAlign: 'center' }}>
//       <Box display="flex" justifyContent="center" mb={2}>
//         <img 
//           src={atlanLogo} 
//           alt="Atlan Stormwater" 
//           style={{ height: 48 }}
//         />
//       </Box>

//       <Typography variant="h4" sx={{ fontWeight: 800, color: 'text.primary' }}>
//         {isSubmitted ? 'Check your email' : 'Forgot password?'}
//       </Typography>

//       <Typography variant="body2" sx={{ color: 'text.secondary' }}>
//         {isSubmitted 
//           ? `We've sent a password reset link to ${getValues('email')}`
//           : 'Enter your email address and we\'ll send you a link to reset your password'
//         }
//       </Typography>
//     </Stack>
//   );

//   const renderForm = () => {
//     if (isSubmitted) {
//       return (
//         <Stack spacing={3} alignItems="center">
//           <Box
//             sx={{
//               width: 80,
//               height: 80,
//               borderRadius: '50%',
//               bgcolor: 'success.lighter',
//               display: 'flex',
//               alignItems: 'center',
//               justifyContent: 'center',
//               mb: 2,
//             }}
//           >
//             <Icon 
//               icon="eva:email-outline" 
//               width={40} 
//               color="success.main"
//             />
//           </Box>

//           <Typography variant="body2" color="text.secondary" textAlign="center">
//             Didn't receive the email? Check your spam folder or{' '}
//             <Link
//               component="button"
//               type="button"
//               onClick={() => setIsSubmitted(false)}
//               sx={{ 
//                 color: 'primary.main',
//                 textDecoration: 'none',
//                 '&:hover': { textDecoration: 'underline' }
//               }}
//             >
//               try again
//             </Link>
//           </Typography>

//           <LoadingButton
//             fullWidth
//             variant="outlined"
//             onClick={() => router.push(paths.auth.customer.login)}
//             startIcon={<Icon icon="eva:arrow-back-outline" width={20} />}
//           >
//             Back to Sign In
//           </LoadingButton>
//         </Stack>
//       );
//     }

//     return (
//       <Stack spacing={3}>
//         <AuthAlert
//           open={!!error}
//           severity="error"
//           message={error || ''}
//           onClose={() => setError(null)}
//         />

//         <RHFTextField 
//           name="email" 
//           label="Email address" 
//           placeholder="name@example.com"
//           InputProps={{
//             startAdornment: (
//               <InputAdornment position="start">
//                 <Icon icon="eva:email-outline" width={20} />
//               </InputAdornment>
//             ),
//           }}
//         />

//         <LoadingButton
//           fullWidth
//           color="primary"
//           size="large"
//           type="submit"
//           variant="contained"
//           loading={isSubmitting}
//           startIcon={<Icon icon="eva:paper-plane-outline" width={20} />}
//           sx={{
//             py: 1.5,
//             fontSize: '1rem',
//             fontWeight: 'bold',
//             boxShadow: (theme: any) => `0 8px 16px 0 ${theme.palette.primary.main}4D`,
//             '&:hover': {
//               boxShadow: (theme: any) => `0 12px 20px 0 ${theme.palette.primary.main}60`,
//             },
//           }}
//         >
//           Send Reset Link
//         </LoadingButton>

//         <Link
//           component="button"
//           type="button"
//           onClick={() => router.push(paths.auth.customer.login)}
//           variant="body2"
//           sx={{ 
//             alignSelf: 'center',
//             color: 'text.secondary',
//             textDecoration: 'none',
//             '&:hover': { 
//               color: 'primary.main',
//               textDecoration: 'underline' 
//             }
//           }}
//         >
//           ← Back to Sign In
//         </Link>
//       </Stack>
//     );
//   };

//   return (
//     <AuthCard>
//       <FormProvider methods={methods} onSubmit={onSubmit}>
//         {renderHead}
//         {renderForm()}
//       </FormProvider>
//     </AuthCard>
//   );
// }




import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import {
  Alert,
  Box,
  InputAdornment,
  Link,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { LoadingButton } from '@mui/lab';
import { Icon } from '@iconify/react';
import { paths } from '../../routes/paths';
import { useRouter } from '../../routes/hooks';
import { useAuthContext } from '../../auth/hooks/useAuthContext';
import { forgotPasswordValidationSchema } from '../../auth/utils/validation.utils';
import { FormProvider, RHFTextField } from '../../components/hook-form';
import atlanLogo from '../../assets/748483a182279f5d6cb61ab27945444fef7c4eab.png';

// ----------------------------------------------------------------------

interface ForgotPasswordFormData {
  email: string;
}

export default function ForgotPasswordView() {
  const { forgotPassword } = useAuthContext();
  const router = useRouter();

  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const methods = useForm<ForgotPasswordFormData>({
    resolver: yupResolver(forgotPasswordValidationSchema),
    defaultValues: {
      email: '',
    },
  });

  const {
    handleSubmit,
    formState: { isSubmitting },
    getValues,
  } = methods;

  const onSubmit = handleSubmit(async (data) => {
    try {
      setError(null);
      await forgotPassword(data.email);
      setIsSubmitted(true);
    } catch (err: any) {
      setError(err.message);
    }
  });

  const handleBackToSignIn = () => {
    router.push('/');
  };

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
        <Box display={{ xs: 'flex', md: 'none' }} justifyContent="center" mb={2.5}>
          <img src={atlanLogo} alt="Atlan Stormwater" style={{ height: 48, width: 'auto' }} />
        </Box>

        <Box mb={2}>
          <Typography variant="h4" fontWeight={700} fontSize="1.6rem" color="text.primary" mb={0.5}>
            {isSubmitted ? 'Check your email' : 'Forgot Password?'}
          </Typography>
          <Typography variant="body2" fontWeight={400} fontSize="0.875rem" color="text.secondary">
            {isSubmitted
              ? `We've sent a password reset link to ${getValues('email')}`
              : 'Enter your email address and we will send you a link to reset your password.'}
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
              <Icon icon="mdi:email-outline" width={34} color="#2e7d32" />
            </Box>

            <Typography variant="body2" color="text.secondary" textAlign="center">
              Didn&apos;t receive the email? Check your spam folder or{' '}
              <Link
                component="button"
                type="button"
                onClick={() => setIsSubmitted(false)}
                sx={{
                  color: '#1a47b8',
                  fontWeight: 600,
                  textDecoration: 'none',
                  '&:hover': { textDecoration: 'underline' },
                }}
              >
                try again
              </Link>
            </Typography>

            <LoadingButton
              fullWidth
              variant="contained"
              onClick={handleBackToSignIn}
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
              Back to Sign In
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
                  Email Address
                </Typography>
                <RHFTextField
                  name="email"
                  placeholder="Enter your email address"
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Icon icon="mdi:email-outline" width={18} color="#9e9e9e" />
                      </InputAdornment>
                    ),
                  }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: 1.5,
                      fontSize: '0.875rem',
                    },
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
                Send Reset Link
              </LoadingButton>

              <Link
                component="button"
                type="button"
                variant="body2"
                underline="hover"
                onClick={handleBackToSignIn}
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