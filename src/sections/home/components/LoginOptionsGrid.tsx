// import { Stack, Container, Box } from "@mui/material";
// import { CustomerAccessCard, StaffAccessCard } from "./";

// // ----------------------------------------------------------------------

// export default function LoginOptionsGrid() {
//   return (
//     <Container maxWidth="md" sx={{ pb: 6 }}>
//       <Stack
//         direction={{ xs: 'column', md: 'row' }}
//         spacing={4}
//         sx={{ width: '100%' }}
//       >
//         <Box sx={{ flex: 1 }}>
//           <CustomerAccessCard />
//         </Box>
//         <Box sx={{ flex: 1 }}>
//           <StaffAccessCard />
//         </Box>
//       </Stack>
//     </Container>
//   );
// }




import { useState } from 'react';
import { Box, Typography, Paper } from '@mui/material';
import { CustomerAccessCard, StaffAccessCard } from './';

// ----------------------------------------------------------------------

export default function LoginOptionsGrid() {
  const [activeTab, setActiveTab] = useState<'customer' | 'staff'>('customer');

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
        {/* Welcome Back heading */}
        <Box mb={2}>
          <Typography variant="h4" fontWeight={700} fontSize="1.6rem" color="text.primary" mb={0.5}>
            Welcome Back
          </Typography>
          <Typography variant="body2" fontWeight={400} fontSize="0.875rem" color="text.secondary">
            Sign in to access your projects and reports.
          </Typography>
        </Box>

        {/* Render active tab */}
        {activeTab === 'customer' ? (
          <CustomerAccessCard activeTab={activeTab} onTabChange={setActiveTab} />
        ) : (
          <StaffAccessCard activeTab={activeTab} onTabChange={setActiveTab} />
        )}
      </Paper>
    </Box>
  );
}