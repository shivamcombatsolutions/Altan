import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Drawer,
  Box,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Collapse,
  Typography,
  Stack,
} from '@mui/material';
import { Icon } from '@iconify/react';
import { useRouter } from '../../../routes/hooks';
import { useAuthContext } from '../../../auth/hooks/useAuthContext';
import { getFilteredNavConfig, NavItem } from '../config-navigation';
import { paths } from '../../../routes/paths';
import { useState } from 'react';

// ----------------------------------------------------------------------

interface DashboardSidebarProps {
  open: boolean;
  onClose: () => void;
}

interface NavItemComponentProps {
  item: NavItem;
  level: number;
  pathname: string;
  onItemClick: (item: NavItem) => void;
}

type NavMatchState = 'none' | 'self' | 'child' | 'descendant';

function isExactMatch(item: NavItem, pathname: string): boolean {
  if (pathname === item.path) {
    return true;
  }

  if (item.matchPaths?.includes(pathname)) {
    return true;
  }

  if (item.matchPrefixes?.some((prefix) => pathname.startsWith(prefix))) {
    return true;
  }

  return false;
}

function getNavMatchState(item: NavItem, pathname: string): NavMatchState {
  if (isExactMatch(item, pathname)) {
    return 'self';
  }

  if (!item.children?.length) {
    return 'none';
  }

  for (const child of item.children) {
    const childState = getNavMatchState(child, pathname);

    if (childState === 'self') {
      return 'child';
    }

    if (childState === 'child' || childState === 'descendant') {
      return 'descendant';
    }
  }

  return 'none';
}

function NavItemComponent({ 
  item, 
  level, 
  pathname, 
  onItemClick 
}: NavItemComponentProps) {
  const [open, setOpen] = useState(false);
  const hasChildren = item.children && item.children.length > 0;
  const matchState = getNavMatchState(item, pathname);
  const isSelfActive = matchState === 'self';
  const isParentActive = matchState === 'child';
  const isActiveBranch = matchState !== 'none';

  useEffect(() => {
    if (isActiveBranch) {
      setOpen(true);
    }
  }, [isActiveBranch]);

  const handleClick = () => {
    if (hasChildren) {
      setOpen(!open);
    } else {
      onItemClick(item);
    }
  };

  return (
    <>
      <ListItem disablePadding>
        <ListItemButton
          onClick={handleClick}
          sx={{
            pl: 2 + level * 2,
            pr: 2,
            py: 1,
            borderRadius: 1,
            mx: 1,
            mb: 0.5,
            bgcolor: isParentActive ? 'primary.lighter' : isSelfActive && level > 0 ? 'grey.200' : isSelfActive ? 'primary.lighter' : 'transparent',
            color: isParentActive || isSelfActive ? (isSelfActive && level > 0 ? 'text.primary' : 'primary.main') : 'text.primary',
            '&:hover': {
              bgcolor: isParentActive ? 'primary.lighter' : isSelfActive && level > 0 ? 'grey.300' : isSelfActive ? 'primary.lighter' : 'action.hover',
            },
          }}
        >
          <ListItemIcon
            sx={{
              minWidth: 36,
              color: isParentActive || isSelfActive ? (isSelfActive && level > 0 ? 'text.secondary' : 'primary.main') : 'text.secondary',
            }}
          >
            <Icon icon={item.icon} width={20} />
          </ListItemIcon>
          
          <ListItemText
            primary={item.title}
            slotProps={{
              primary: {
                fontSize: '0.875rem',
                fontWeight: isParentActive || isSelfActive ? 600 : 500,
              }
            }}
          />
          
          {hasChildren && (
            <Icon
              icon={open ? 'eva:chevron-up-outline' : 'eva:chevron-down-outline'}
              width={16}
            />
          )}
        </ListItemButton>
      </ListItem>

      {hasChildren && (
        <Collapse in={open} timeout="auto" unmountOnExit>
          <List disablePadding>
            {item.children?.map((child) => (
              <NavItemComponent
                key={child.path}
                item={child}
                level={level + 1}
                pathname={pathname}
                onItemClick={onItemClick}
              />
            ))}
          </List>
        </Collapse>
      )}
    </>
  );
}

export default function DashboardSidebar({ open, onClose }: DashboardSidebarProps) {
  const { user } = useAuthContext();
  const router = useRouter();
  const { pathname } = useLocation();

  const userRoles = [user?.role, ...(user?.permissions || [])].filter(Boolean) as string[];
  const navConfig = getFilteredNavConfig(userRoles);

  const handleItemClick = (item: NavItem) => {
    const isCreateFlow = item.path === paths.projectCreation.calculatorSelection;
    const isIfdDataList = item.path === paths.dashboard.management.ifdData;

    if (isCreateFlow) {
      router.push(item.path, { resetCreateFlow: true });
    } else if (isIfdDataList) {
      router.push(item.path, { resetIfdRegionPage: Date.now() });
    } else {
      router.push(item.path);
    }

    onClose(); // Close mobile sidebar after navigation
  };

  const renderContent = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Sidebar Header
      <Box sx={{ p: 3, pb: 2 }}>
        <Stack spacing={1}>
          <Typography variant="h6" fontWeight={700} color="text.primary">
            Navigation
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {user?.role === 'customer' ? 'Customer Portal' : 'Staff Portal'}
          </Typography>
        </Stack>
      </Box>

      <Divider /> */}

      {/* Navigation Items */}
      <Box sx={{ flexGrow: 1, overflowY: 'auto', overflowX: 'hidden', pt: {xs: 7, md: 2},
        scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' } }}>
        <List disablePadding>
          {navConfig.map((item) => (
            <NavItemComponent
              key={item.path}
              item={item}
              level={0}
              pathname={pathname}
              onItemClick={handleItemClick}
            />
          ))}
        </List>
      </Box>

      {/* Sidebar Footer */}
      <Box sx={{ p: 2.5 }}>
        <Box
          sx={{
            p: 2,
            borderRadius: 2,
            background: 'linear-gradient(135deg, #1a47b8 0%, #0d35a0 100%)',
            color: '#fff',
          }}
        >
          <Stack spacing={1}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Icon icon="mdi:headset" width={20} color="rgba(255,255,255,0.9)" />
              <Typography variant="subtitle2" fontWeight={700} color="inherit" fontSize="0.82rem">
                Need Engineering Support?
              </Typography>
            </Box>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.75)', fontSize: '0.72rem', lineHeight: 1.4 }}>
              Our team is ready to help with your stormwater projects.
            </Typography>
            <Box
              component="button"
              onClick={() => router.push('/support')}
              sx={{
                mt: 0.5,
                py: 0.8,
                px: 1.5,
                border: '1px solid rgba(255,255,255,0.5)',
                borderRadius: 1.5,
                bgcolor: 'rgba(255,255,255,0.15)',
                color: '#fff',
                fontSize: '0.75rem',
                fontWeight: 700,
                cursor: 'pointer',
                textAlign: 'center',
                letterSpacing: '0.02em',
                '&:hover': {
                  bgcolor: 'rgba(255,255,255,0.25)',
                },
              }}
            >
              Contact Support
            </Box>
          </Stack>
        </Box>
      </Box>
    </Box>
  );

  return (
    <>
      {/* Desktop Sidebar — hidden on mobile so it takes NO flex space */}
      <Drawer
        variant="permanent"
        sx={{
          width: { xs: 0, lg: 280 },
          flexShrink: 0,
          display: { xs: 'none', lg: 'block' },
          '& .MuiDrawer-paper': {
            width: 280,
            boxSizing: 'border-box',
            borderRight: '1px solid',
            borderColor: 'divider',
            bgcolor: 'background.paper',
            top: 64,
            height: 'calc(100vh - 64px)',
          },
        }}
      >
        {renderContent}
      </Drawer>

      {/* Mobile Sidebar */}
      <Drawer
        variant="temporary"
        open={open}
        onClose={onClose}
        ModalProps={{
          keepMounted: true, // Better open performance on mobile
        }}
        sx={{
          '& .MuiDrawer-paper': {
            width: 280,
            display: { xs: 'flex', lg: 'none' },
            boxSizing: 'border-box',
            bgcolor: 'background.paper',
          },
        }}
      >
        {renderContent}
      </Drawer>
    </>
  );
}
