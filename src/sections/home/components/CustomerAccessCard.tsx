// import { useState } from "react";
// import {
//   Card,
//   CardContent,
//   Typography,
//   Button,
//   Stack,
//   Box,
//   Divider,
//   Avatar,
// } from "@mui/material";
// import { LoadingButton } from "@mui/lab";
// import { Icon } from "@iconify/react";
// import { useRouter } from "../../../routes/hooks";
// import { paths } from "../../../routes/paths";
// import { setGoogleOAuthOrigin } from "../../../auth/utils/google-oauth.utils";

// // ----------------------------------------------------------------------

// export default function CustomerAccessCard() {
//   const router = useRouter();
//   const [googleLoading, setGoogleLoading] = useState(false);

//   const handleGoogleLogin = () => {
//     setGoogleLoading(true);
//     setGoogleOAuthOrigin(window.location.pathname);
//     window.location.href = `${import.meta.env.VITE_HOST_API}/google/login`;
//   };

//   return (
//     <Card
//       sx={{
//         p: 3,
//         height: "100%",
//         boxShadow: (theme) => theme.shadows[8],
//         transition: "all 0.3s ease-in-out",
//         "&:hover": {
//           boxShadow: (theme) => theme.shadows[16],
//           transform: "translateY(-4px)",
//         },
//       }}
//     >
//       <CardContent sx={{ p: 0, "&:last-child": { pb: 0 } }}>
//         <Box textAlign="center" mb={3}>
//           <Avatar
//             sx={{
//               width: 56,
//               height: 56,
//               mx: "auto",
//               mb: 2,
//               background: "linear-gradient(135deg, #0B5CFF 0%, #4D8FFF 100%)",
//               boxShadow: (theme) => theme.shadows[4],
//             }}
//           >
//             <Icon icon="eva:people-outline" width={28} />
//           </Avatar>

//           <Typography
//             variant="h5"
//             fontWeight="bold"
//             color="text.primary"
//             mb={0.5}
//           >
//             Customer Access
//           </Typography>

//           <Typography variant="body2" color="text.secondary">
//             Engineers and design professionals
//           </Typography>
//         </Box>

//         <Stack spacing={2}>
//           <Button
//             fullWidth
//             variant="contained"
//             size="large"
//             onClick={() => router.push(paths.auth.customer.login)}
//             startIcon={<Icon icon="eva:log-in-outline" width={20} />}
//             sx={{
//               py: 1.5,
//               bgcolor: "#0B5CFF",
//               "&:hover": {
//                 bgcolor: "#0047FF",
//               },
//               fontWeight: 600,
//             }}
//           >
//             Customer Login
//           </Button>

//           <Button
//             fullWidth
//             variant="outlined"
//             size="large"
//             onClick={() => router.push(paths.auth.customer.register)}
//             startIcon={<Icon icon="eva:person-add-outline" width={20} />}
//             sx={{
//               py: 1.5,
//               borderWidth: 2,
//               borderColor: "#0B5CFF",
//               color: "#0B5CFF",
//               fontWeight: 600,
//               "&:hover": {
//                 borderWidth: 2,
//                 bgcolor: "rgba(11, 92, 255, 0.08)",
//               },
//             }}
//           >
//             Create Account
//           </Button>
//         </Stack>

//         <Divider sx={{ my: 3 }}>
//           <Typography variant="caption" color="text.disabled">
//             Or
//           </Typography>
//         </Divider>

//         <LoadingButton
//           fullWidth
//           variant="outlined"
//           size="large"
//           loading={googleLoading}
//           onClick={handleGoogleLogin}
//           startIcon={
//             !googleLoading && (
//               <Box component="svg" width={16} height={16} viewBox="0 0 24 24">
//                 <path
//                   fill="#4285F4"
//                   d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
//                 />
//                 <path
//                   fill="#34A853"
//                   d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
//                 />
//                 <path
//                   fill="#FBBC05"
//                   d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
//                 />
//                 <path
//                   fill="#EA4335"
//                   d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
//                 />
//               </Box>
//             )
//           }
//           sx={{
//             py: 1.5,
//             color: "text.secondary",
//             borderColor: "divider",
//             fontWeight: 500,
//             "&:hover": {
//               bgcolor: "action.hover",
//               borderColor: "text.secondary",
//             },
//           }}
//         >
//           Sign in with Google
//         </LoadingButton>

//         <Typography
//           variant="caption"
//           color="text.secondary"
//           textAlign="center"
//           display="block"
//           mt={2}
//         >
//           For external engineers and design professionals
//         </Typography>
//       </CardContent>
//     </Card>
//   );
// }




import { useState } from 'react';
import {
  Box,
  Typography,
  TextField,
  InputAdornment,
  IconButton,
  Checkbox,
  FormControlLabel,
  Divider,
  Tabs,
  Tab,
  Link,
  Alert,
} from '@mui/material';
import { LoadingButton } from '@mui/lab';
import { Icon } from '@iconify/react';
import { useRouter } from '../../../routes/hooks';
import { paths } from '../../../routes/paths';
import { setGoogleOAuthOrigin } from '../../../auth/utils/google-oauth.utils';
import { useAuthContext } from '../../../auth/hooks/useAuthContext';

// ----------------------------------------------------------------------

type Props = {
  activeTab: 'customer' | 'staff';
  onTabChange: (tab: 'customer' | 'staff') => void;
};

export default function CustomerAccessCard({ activeTab, onTabChange }: Props) {
  const router = useRouter();
  const { login, error, clearError, loading } = useAuthContext();
  const [showPassword, setShowPassword] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleGoogleLogin = () => {
    setGoogleLoading(true);
    setGoogleOAuthOrigin(window.location.pathname);
    window.location.href = `${import.meta.env.VITE_HOST_API}/google/login`;
  };

  const handleLogin = async () => {
    try {
      clearError();
      await login({ email, password });
      router.push('/dashboard');
    } catch (err: any) {
      console.error('Login error:', err.message);
    }
  };

  return (
    <Box>
      {/* Tabs: Customer | Staff */}
      <Tabs
        value={0}
        sx={{
          mb: 2,
          borderBottom: '1px solid #e8eaf0',
          '& .MuiTabs-indicator': { bgcolor: '#1a47b8', height: 2 },
          '& .MuiTab-root': {
            textTransform: 'none',
            fontWeight: 600,
            fontSize: '0.875rem',
            minHeight: 40,
            px: 2,
          },
        }}
      >
        <Tab
          label="Customer"
          icon={<Icon icon="mdi:account-outline" width={18} />}
          iconPosition="start"
          onClick={() => onTabChange('customer')}
          sx={{ color: '#1a47b8', '&.Mui-selected': { color: '#1a47b8' } }}
        />
        <Tab
          label="Staff"
          icon={<Icon icon="mdi:account-group-outline" width={18} />}
          iconPosition="start"
          onClick={() => onTabChange('staff')}
          sx={{ color: '#888', '&.Mui-selected': { color: '#888' } }}
        />
      </Tabs>

      {/* Email field */}
      <Box mb={1.5}>
        <Typography variant="body2" fontWeight={600} fontSize="0.8rem" mb={0.5} color="text.primary">
          Email Address
        </Typography>
        <TextField
          fullWidth
          placeholder="Enter your email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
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

      {/* Password field */}
      <Box mb={1.5}>
        <Typography variant="body2" fontWeight={600} fontSize="0.8rem" mb={0.5} color="text.primary">
          Password
        </Typography>
        <TextField
          fullWidth
          type={showPassword ? 'text' : 'password'}
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Icon icon="mdi:lock-outline" width={18} color="#9e9e9e" />
              </InputAdornment>
            ),
            endAdornment: (
              <InputAdornment position="end">
                <IconButton onClick={() => setShowPassword(!showPassword)} edge="end" size="small">
                  <Icon icon={showPassword ? 'mdi:eye-outline' : 'mdi:eye-off-outline'} width={18} color="#9e9e9e" />
                </IconButton>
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

      {/* Remember me + Forgot password */}
      <Box display="flex" alignItems="center" justifyContent="space-between" mb={1.5}>
        <FormControlLabel
          control={
            <Checkbox
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              size="small"
              sx={{ color: '#1a47b8', '&.Mui-checked': { color: '#1a47b8' } }}
            />
          }
          label={
            <Typography variant="body2" color="text.secondary">
              Remember me
            </Typography>
          }
        />
        <Link
          component="button"
          variant="body2"
          underline="hover"
          onClick={() => router.push(paths.auth.customer.forgotPassword)}
          sx={{ color: '#1a47b8', fontWeight: 500 }}
        >
          Forgot Password?
        </Link>
      </Box>

      {/* Error alert */}
      {error && (
        <Alert severity="error" onClose={clearError} sx={{ mb: 1.5, fontSize: '0.8rem' }}>
          {error}
        </Alert>
      )}

      {/* Login button */}
      <LoadingButton
        fullWidth
        variant="contained"
        size="large"
        loading={loading}
        onClick={handleLogin}
        sx={{
          py: 1,
          bgcolor: '#1a47b8',
          borderRadius: 1.5,
          fontWeight: 600,
          fontSize: '0.875rem',
          textTransform: 'none',
          mb: 1.5,
          '&:hover': { bgcolor: '#0d35a0' },
        }}
      >
        Login
      </LoadingButton>

      {/* Divider or */}
      <Divider sx={{ mb: 1.5 }}>
        <Typography variant="body2" color="text.disabled">
          or
        </Typography>
      </Divider>

      {/* Google SSO */}
      <LoadingButton
        fullWidth
        variant="outlined"
        size="large"
        loading={googleLoading}
        onClick={handleGoogleLogin}
        startIcon={
          !googleLoading && (
            <Box component="svg" width={20} height={20} viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </Box>
          )
        }
        sx={{
          py: 1,
          color: 'text.primary',
          borderColor: '#e0e0e0',
          borderRadius: 1.5,
          textTransform: 'none',
          fontWeight: 600,
          fontSize: '0.875rem',
          mb: 1.5,
          '&:hover': { borderColor: '#bdbdbd', bgcolor: 'action.hover' },
        }}
      >
        Continue with Google
      </LoadingButton>

      {/* Help */}
      <Typography variant="body2" color="text.secondary" textAlign="center">
        Need help?{' '}
        <Link href="mailto:support@atlanstormwater.com.au" underline="hover" sx={{ color: '#1a47b8', fontWeight: 500 }}>
          Contact Support
        </Link>
      </Typography>
    </Box>
  );
}