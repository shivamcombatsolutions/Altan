// import { Box, AppBar, Toolbar } from '@mui/material';
// import atlanLogo from '../../../assets/748483a182279f5d6cb61ab27945444fef7c4eab.png';

// export default function HomeHeader() {
//   return (
//     <AppBar 
//       position="static" 
//       elevation={0}
//       sx={{
//         bgcolor: '#001F4D',
//         borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
//       }}
//     >
//       <Toolbar sx={{ px: { xs: 2, md: 6 }, py: 1.5 }}>
//         <Box display="flex" alignItems="center" gap={1}>
//           <img 
//             src={atlanLogo} 
//             alt="Atlan Stormwater" 
//             style={{ height: 28, width: 'auto' }}
//           />
//         </Box>
//       </Toolbar>
//     </AppBar>
//   );
// }



import { Box, AppBar, Toolbar, Select, MenuItem, Typography } from '@mui/material';
import { Icon } from '@iconify/react';
import atlanLogo from '../../../assets/748483a182279f5d6cb61ab27945444fef7c4eab.png';

// ----------------------------------------------------------------------

export default function HomeHeader() {
  return (
    <AppBar
      position="static"
      elevation={0}
      sx={{
        bgcolor: 'transparent',
        borderBottom: 'none',
        position: 'absolute',
        top: 0,
        right: 0,
        left: 0,
        zIndex: 10,
        pointerEvents: 'none',
      }}
    >
      <Toolbar sx={{ justifyContent: 'flex-end', px: { xs: 2, md: 4 }, py: 1 }}>
        <Box
          display="flex"
          alignItems="center"
          gap={0.5}
          sx={{
            pointerEvents: 'all',
            color: 'text.secondary',
            cursor: 'pointer',
          }}
        >
          {/* <Icon icon="mdi:web" width={18} style={{ color: '#555' }} />
          <Typography variant="body2" sx={{ color: '#333', fontWeight: 500 }}>
            English
          </Typography>
          <Icon icon="mdi:chevron-down" width={18} style={{ color: '#555' }} /> */}
        </Box>
      </Toolbar>
    </AppBar>
  );
}
