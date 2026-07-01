// import { Box, Typography, Container } from '@mui/material';
// import { alpha } from '@mui/material/styles';

// // ----------------------------------------------------------------------

// export default function HomeFooter() {
//   return (
//     <Box
//       component="footer"
//       sx={{
//         bgcolor: '#001F4D',
//         color: 'white',
//         py: 3,
//         borderTop: `1px solid ${alpha('#ffffff', 0.1)}`,
//       }}
//     >
//       <Container maxWidth="lg">
//         <Typography
//           variant="caption"
//           sx={{
//             display: 'block',
//             textAlign: 'center',
//             color: alpha('#ffffff', 0.7),
//             fontSize: '0.75rem',
//           }}
//         >
//           © 2026 Atlan Stormwater. Professional Engineering Calculator Suite.
//         </Typography>
//       </Container>
//     </Box>
//   );
// }


import { Box, Typography, Link, Container } from '@mui/material';
import { alpha } from '@mui/material/styles';

// ----------------------------------------------------------------------

export default function HomeFooter() {
  return (
    <Box
      component="footer"
      sx={{
        bgcolor: '#001433',
        color: 'white',
        py: 2,
        borderTop: `1px solid ${alpha('#ffffff', 0.08)}`,
      }}
    >
      <Container maxWidth="xl">
        <Box
          display="flex"
          alignItems="center"
          justifyContent="space-between"
          flexWrap="wrap"
          gap={1}
        >
          <Typography
            variant="caption"
            sx={{ color: alpha('#ffffff', 0.6), fontSize: '0.75rem' }}
          >
            © 2024 Atlan Stormwater Solutions Pty Ltd.
          </Typography>

          <Box display="flex" alignItems="center" gap={2}>
            <Link
              href="#"
              underline="hover"
              sx={{ color: alpha('#ffffff', 0.6), fontSize: '0.75rem' }}
            >
              Privacy Policy
            </Link>
            <Box sx={{ width: 1, height: 12, bgcolor: alpha('#ffffff', 0.2) }} />
            <Link
              href="#"
              underline="hover"
              sx={{ color: alpha('#ffffff', 0.6), fontSize: '0.75rem' }}
            >
              Terms of Service
            </Link>
          </Box>
        </Box>
      </Container>
    </Box>
  );
}
