import { useState } from 'react';
import {
  AppBar,
  Toolbar,
  Box,
  IconButton,
  Avatar,
  Typography,
  Popover,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  Button,
  Stack,
} from '@mui/material';
import { Icon } from '@iconify/react';
import { useAuthContext } from '../../../auth/hooks/useAuthContext';
import { useRouter } from '../../../routes/hooks';
import { paths } from '../../../routes/paths';
import atlanLogo from '../../../assets/748483a182279f5d6cb61ab27945444fef7c4eab.png';

// ----------------------------------------------------------------------

interface DashboardHeaderProps {
  onToggleSidebar: () => void;
}

export default function DashboardHeader({ 
  onToggleSidebar
}: DashboardHeaderProps) {
  const { user, logout } = useAuthContext();
  const router = useRouter();
  
  const [profilePopover, setProfilePopover] = useState<HTMLElement | null>(null);

  const handleProfileClick = (event: React.MouseEvent<HTMLElement>) => {
    setProfilePopover(event.currentTarget);
  };

  const handleProfileClose = () => {
    setProfilePopover(null);
  };

  const handleLogout = async () => {
    try {
      await logout();
      router.push('/');
    } catch (error) {
      console.error('Logout error:', error);
    }
    handleProfileClose();
  };

  const handleProfile = () => {
    router.push('/profile');
    handleProfileClose();
  };

  const handleSettings = () => {
    router.push('/settings');
    handleProfileClose();
  };

  return (
    <>
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          bgcolor: 'background.paper',
          borderBottom: '1px solid',
          borderColor: 'divider',
          zIndex: (theme) => theme.zIndex.drawer + 1,
        }}
      >
        <Toolbar sx={{ px: { xs: 2, md: 3 } }}>
          {/* Mobile menu button */}
          <IconButton
            onClick={onToggleSidebar}
            sx={{
              mr: 2,
              display: { lg: 'none' },
              color: 'text.primary',
            }}
          >
            <Icon icon="eva:menu-2-outline" width={24} />
          </IconButton>

          {/* Logo */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              cursor: 'pointer',
            }}
            onClick={() => router.push('/dashboard')}
          >
            <img 
              src={atlanLogo} 
              alt="Atlan Stormwater" 
              style={{ height: 32, marginRight: 12 }}
            />
            {/* <Typography
              variant="h6"
              sx={{
                fontWeight: 700,
                color: 'text.primary',
                display: { xs: 'none', sm: 'block' },
              }}
            >
              Atlan Stormwater
            </Typography> */}
          </Box>

          <Box sx={{ flexGrow: 1 }} />

          {/* Right side actions */}
          <Stack direction="row" alignItems="center" spacing={1}>
            {/* New Project Button */}
            {/* <Button
              variant="contained"
              startIcon={<Icon icon="eva:plus-outline" width={20} />}
              onClick={() => router.push(paths.projectCreation.calculatorSelection)}
              sx={{
                display: { xs: 'none', sm: 'flex' },
                bgcolor: 'primary.main',
                '&:hover': {
                  bgcolor: 'primary.dark',
                },
              }}
            >
              New Project
            </Button> */}

            {/* Notifications */}
            <IconButton
              sx={{
                color: 'text.secondary',
                '&:hover': {
                  bgcolor: 'action.hover',
                },
              }}
            >
              <Icon icon="eva:bell-outline" width={24} />
            </IconButton>

            {/* Profile */}
            <IconButton
              onClick={handleProfileClick}
              sx={{
                p: 0.5,
                ml: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <Avatar
                sx={{
                  width: 36,
                  height: 36,
                  bgcolor: 'primary.main',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                }}
              >
                {user?.full_name?.charAt(0)?.toUpperCase() || 'U'}
              </Avatar>
            </IconButton>
          </Stack>
        </Toolbar>
      </AppBar>

      {/* Profile Popover */}
      <Popover
        open={Boolean(profilePopover)}
        anchorEl={profilePopover}
        onClose={handleProfileClose}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
        PaperProps={{
          sx: {
            mt: 1,
            width: 280,
            boxShadow: (theme) => theme.shadows[8],
          },
        }}
      >
        {/* User Info */}
        <Box sx={{ p: 3, pb: 2 }}>
          <Stack direction="row" alignItems="center" spacing={2}>
            <Avatar
              sx={{
                width: 48,
                height: 48,
                bgcolor: 'primary.main',
                fontSize: '1.125rem',
                fontWeight: 600,
              }}
            >
              {user?.full_name?.charAt(0)?.toUpperCase() || 'U'}
            </Avatar>
            <Box>
              <Typography variant="subtitle1" fontWeight={600}>
                {user?.full_name || 'User'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {user?.email}
              </Typography>
              {user?.company_name && (
                <Typography variant="caption" color="text.secondary">
                  {user.company_name}
                </Typography>
              )}
            </Box>
          </Stack>
        </Box>

        <Divider />

        {/* Menu Items */}
        <List sx={{ py: 1 }}>
          <ListItem disablePadding>
            <ListItemButton onClick={handleProfile}>
              <ListItemIcon>
                <Icon icon="eva:person-outline" width={20} />
              </ListItemIcon>
              <ListItemText primary="Profile" />
            </ListItemButton>
          </ListItem>
          
          <ListItem disablePadding>
            <ListItemButton onClick={handleSettings}>
              <ListItemIcon>
                <Icon icon="eva:settings-outline" width={20} />
              </ListItemIcon>
              <ListItemText primary="Settings" />
            </ListItemButton>
          </ListItem>
          
          <ListItem disablePadding>
            <ListItemButton>
              <ListItemIcon>
                <Icon icon="eva:question-mark-circle-outline" width={20} />
              </ListItemIcon>
              <ListItemText primary="Help & Support" />
            </ListItemButton>
          </ListItem>
        </List>

        <Divider />

        {/* Logout */}
        <Box sx={{ p: 2 }}>
          <Button
            fullWidth
            variant="outlined"
            color="error"
            startIcon={<Icon icon="eva:log-out-outline" width={20} />}
            onClick={handleLogout}
          >
            Logout
          </Button>
        </Box>
      </Popover>
    </>
  );
}
