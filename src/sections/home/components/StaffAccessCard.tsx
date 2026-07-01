// import { useState } from 'react';
// import {
//   Card,
//   CardContent,
//   Typography,
//   Button,
//   Box,
//   Avatar,
//   Alert,
//   Divider,
// } from '@mui/material';
// import { Icon } from '@iconify/react';
// import { useRouter } from '../../../routes/hooks';
// import { paths } from '../../../routes/paths';
// import { setSamlOAuthOrigin } from '../../../auth/utils/saml-oauth.utils';
// import SocialLoginButton from '../../../components/auth/SocialLoginButton';

// // ----------------------------------------------------------------------

// export default function StaffAccessCard() {
//   const router = useRouter();
//   const [o365Loading, setO365Loading] = useState(false);

//   const handleO365Login = () => {
//     setO365Loading(true);
//     setSamlOAuthOrigin(window.location.pathname);
//     window.location.href = `${import.meta.env.VITE_HOST_API}/saml/login`;
//   };

//   return (
//     <Card
//       sx={{
//         p: 3,
//         height: '100%',
//         boxShadow: (theme) => theme.shadows[8],
//         border: '2px solid rgba(255, 107, 53, 0.2)',
//         transition: 'all 0.3s ease-in-out',
//         '&:hover': {
//           boxShadow: (theme) => theme.shadows[16],
//           transform: 'translateY(-4px)',
//           borderColor: 'rgba(255, 107, 53, 0.4)',
//         },
//       }}
//     >
//       <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
//         <Box textAlign="center" mb={3}>
//           <Avatar
//             sx={{
//               width: 56,
//               height: 56,
//               mx: 'auto',
//               mb: 2,
//               background: 'linear-gradient(135deg, #FF6B35 0%, #F7931E 100%)',
//               boxShadow: (theme) => theme.shadows[4],
//             }}
//           >
//             <Icon icon="eva:briefcase-outline" width={28} />
//           </Avatar>

//           <Typography variant="h5" fontWeight="bold" color="text.primary" mb={0.5}>
//             Staff Portal
//           </Typography>

//           <Typography variant="body2" color="text.secondary">
//             For Atlan team members
//           </Typography>
//         </Box>

//         <Button
//           fullWidth
//           variant="contained"
//           size="large"
//           onClick={() => router.push(paths.auth.staff.login)}
//           startIcon={<Icon icon="eva:shield-outline" width={20} />}
//           sx={{
//             py: 1.5,
//             bgcolor: '#FF6B35',
//             fontWeight: 600,
//             '&:hover': {
//               bgcolor: '#F7931E',
//             },
//           }}
//         >
//           Staff Login
//         </Button>

//         <Divider sx={{ my: 3 }}>
//           <Typography variant="caption" color="text.disabled">
//             Or
//           </Typography>
//         </Divider>

//         <SocialLoginButton
//           provider="microsoft"
//           loading={o365Loading}
//           onClick={handleO365Login}
//         />

//         <Alert
//           severity="info"
//           icon={<Icon icon="eva:info-outline" />}
//           sx={{
//             mt: 3,
//             bgcolor: 'rgba(255, 107, 53, 0.08)',
//             border: '1px solid rgba(255, 107, 53, 0.2)',
//             '& .MuiAlert-icon': {
//               color: '#FF6B35',
//             },
//             '& .MuiAlert-message': {
//               fontSize: '0.75rem',
//               textAlign: 'center',
//             },
//           }}
//         >
//           <Typography variant="caption" fontWeight="600" color="#FF6B35" display="block">
//             Internal Access Only
//           </Typography>
//           <Typography variant="caption" color="text.secondary">
//             This portal is for Atlan company staff members with authorized credentials.
//           </Typography>
//         </Alert>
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
  Divider,
  Tabs,
  Tab,
  Alert,
} from '@mui/material';
import { LoadingButton } from '@mui/lab';
import { Icon } from '@iconify/react';
import { useRouter } from '../../../routes/hooks';
import { setSamlOAuthOrigin } from '../../../auth/utils/saml-oauth.utils';
import { useAuthContext } from '../../../auth/hooks/useAuthContext';

// ----------------------------------------------------------------------

type Props = {
  activeTab: 'customer' | 'staff';
  onTabChange: (tab: 'customer' | 'staff') => void;
};

export default function StaffAccessCard({ activeTab, onTabChange }: Props) {
  const router = useRouter();
  const { staffLogin, error, clearError, loading } = useAuthContext();
  const [showPassword, setShowPassword] = useState(false);
  const [o365Loading, setO365Loading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleO365Login = () => {
    setO365Loading(true);
    setSamlOAuthOrigin(window.location.pathname);
    window.location.href = `${import.meta.env.VITE_HOST_API}/saml/login`;
  };

  const handleLogin = async () => {
    try {
      clearError();
      await staffLogin({ email, password });
      router.push('/dashboard');
    } catch (err: any) {
      console.error('Staff login error:', err.message);
    }
  };

  return (
    <Box>
      {/* Tabs: Customer | Staff */}
      <Tabs
        value={1}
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
          sx={{ color: '#888', '&.Mui-selected': { color: '#888' } }}
        />
        <Tab
          label="Staff"
          icon={<Icon icon="mdi:account-group-outline" width={18} />}
          iconPosition="start"
          onClick={() => onTabChange('staff')}
          sx={{ color: '#1a47b8', '&.Mui-selected': { color: '#1a47b8' } }}
        />
      </Tabs>

      {/* Email */}
      <Box mb={1.5}>
        <Typography variant="body2" fontWeight={600} fontSize="0.8rem" mb={0.5} color="text.primary">
          Email Address
        </Typography>
        <TextField
          fullWidth
          placeholder="Enter your staff email"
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
            '& .MuiOutlinedInput-root': { borderRadius: 1.5, fontSize: '0.875rem' },
            '& .MuiInputBase-input': { py: '8px' },
          }}
        />
      </Box>

      {/* Password */}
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
            '& .MuiOutlinedInput-root': { borderRadius: 1.5, fontSize: '0.875rem' },
            '& .MuiInputBase-input': { py: '8px' },
          }}
        />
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

      {/* Divider */}
      <Divider sx={{ mb: 1.5 }}>
        <Typography variant="body2" color="text.disabled">or</Typography>
      </Divider>

      {/* Microsoft SSO */}
      <LoadingButton
        fullWidth
        variant="outlined"
        size="large"
        loading={o365Loading}
        onClick={handleO365Login}
        startIcon={
          !o365Loading && (
            <Box component="svg" width={20} height={20} viewBox="0 0 21 21">
              <rect x="1" y="1" width="9" height="9" fill="#F25022" />
              <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
              <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
              <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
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
        Continue with Microsoft
      </LoadingButton>

      {/* Internal only notice */}
      <Alert
        severity="info"
        icon={<Icon icon="mdi:information-outline" />}
        sx={{
          bgcolor: 'rgba(26, 71, 184, 0.06)',
          border: '1px solid rgba(26, 71, 184, 0.2)',
          borderRadius: 1.5,
          '& .MuiAlert-icon': { color: '#1a47b8' },
          '& .MuiAlert-message': { fontSize: '0.78rem', width: '100%', textAlign: 'center' },
        }}
      >
        <Typography variant="caption" fontWeight={700} color="#1a47b8" display="block">
          Internal Access Only
        </Typography>
        <Typography variant="caption" color="text.secondary">
          For Atlan team members with authorized credentials.
        </Typography>
      </Alert>
    </Box>
  );
}