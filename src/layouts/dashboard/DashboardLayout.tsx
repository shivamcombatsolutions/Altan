import { useState } from 'react';
import { Box, Toolbar } from '@mui/material';
import { Outlet } from 'react-router-dom';
// guards
import AuthGuard from '../../auth/guards/authGuard';
// components
import DashboardHeader from './components/DashboardHeader';
import DashboardSidebar from './components/DashboardSidebar';

// ----------------------------------------------------------------------

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleToggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const handleCloseSidebar = () => {
    setSidebarOpen(false);
  };

  return (
    <AuthGuard>
      <Box sx={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
        {/* Header */}
        <DashboardHeader onToggleSidebar={handleToggleSidebar} />

        {/* Sidebar */}
        <DashboardSidebar open={sidebarOpen} onClose={handleCloseSidebar} />

        {/* Main Content */}
        <Box
          component="main"
          sx={{
            flexGrow: 1,
            display: 'flex',
            flexDirection: 'column',
            height: '100vh',
            overflow: 'hidden',
            bgcolor: 'background.default',
            width: { xs: '100%', lg: 'calc(100% - 280px)' },
            minWidth: 0,
          }}
        >
          {/* Toolbar spacer for fixed header */}
          <Toolbar sx={{ flexShrink: 0 }} />

          {/* Page Content — only this scrolls */}
          <Box
            sx={{
              flexGrow: 1,
              overflowY: 'auto',
              overflowX: 'hidden',
              maxWidth: '100%',
              p: { xs: 1.5, sm: 2, md: 3 },
              scrollbarWidth: 'thin',
              scrollbarColor: '#e0e0e0 transparent',
              '&::-webkit-scrollbar': { width: 4 },
              '&::-webkit-scrollbar-track': { background: 'transparent' },
              '&::-webkit-scrollbar-thumb': { background: '#e0e0e0', borderRadius: 4 },
            }}
          >
            <Outlet />
          </Box>
        </Box>
      </Box>
    </AuthGuard>
  );
}