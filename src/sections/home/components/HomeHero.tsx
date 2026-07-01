// import { Box, Typography, Chip, Container } from '@mui/material';
// import { alpha } from '@mui/material/styles';

// export default function HomeHero() {
//   return (
//     <Box
//       sx={{
//         flexGrow: 1,
//         display: 'flex',
//         flexDirection: 'column',
//         justifyContent: 'center',
//         py: { xs: 4, md: 3},
//       }}
//     >
//       <Container maxWidth="lg">
//         <Box
//           sx={{
//             textAlign: 'center',
//             color: 'white',
//             maxWidth: 800,
//             mx: 'auto',
//           }}
//         >
//           <Chip
//             label="Professional Engineering Tools"
//             sx={{
//               mb: 3,
//               px: 2,
//               py: 0.5,
//               bgcolor: alpha('#ffffff', 0.2),
//               color: 'white',
//               fontSize: '0.75rem',
//               fontWeight: 500,
//               backdropFilter: 'blur(4px)',
//               border: `1px solid ${alpha('#ffffff', 0.3)}`,
//               '& .MuiChip-label': {
//                 px: 1,
//               },
//             }}
//           />
          
//           <Typography
//             variant="h2"
//             sx={{
//               fontWeight: 700,
//               fontSize: { xs: '2rem', sm: '2.5rem', md: '3rem', lg: '3.5rem' },
//               lineHeight: 1.2,
//               letterSpacing: '-0.02em',
//               mb: 3,
//             }}
//           >
//             Stormwater Design & Product Configuration Platform
//           </Typography>
          
//           <Typography
//             variant="h6"
//             sx={{
//               fontSize: { xs: '1rem', md: '1.125rem' },
//               color: alpha('#ffffff', 0.8),
//               fontWeight: 400,
//               lineHeight: 1.6,
//               maxWidth: 600,
//               mx: 'auto',
//             }}
//           >
//             Advanced engineering calculators for stormwater treatment, detention, retention,
//             infiltration tanks, and hydrocarbon treatment systems.
//           </Typography>
//         </Box>
//       </Container>
//     </Box>
//   );
// }






import { Box, Typography, Container } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Icon } from '@iconify/react';
import atlanLogo from '../../../assets/748483a182279f5d6cb61ab27945444fef7c4eab.png';

// ----------------------------------------------------------------------

const features = [
  {
    icon: 'mdi:cube-outline',
    title: 'Tank Design',
    desc: 'Intelligent sizing and configuration of Atlan systems.',
  },
  {
    icon: 'mdi:water-outline',
    title: 'Hydrograph Analysis',
    desc: 'Advanced modelling and storm event validation.',
  },
  {
    icon: 'mdi:cube-scan',
    title: '3D Layout',
    desc: 'Interactive 3D visualisation and tank arrangement.',
  },
  {
    icon: 'mdi:file-chart-outline',
    title: 'Engineering Reports',
    desc: 'Professional reports ready for approval and submission.',
  },
];

const stats = [
  { icon: 'mdi:map-marker-outline', title: 'Australian', sub: 'Engineering Platform' },
  { icon: 'mdi:shield-check-outline', title: 'Stormwater', sub: 'Specialists Since 1972' },
  { icon: 'mdi:account-group-outline', title: 'Design, Validation', sub: '& Reporting' },
  { icon: 'mdi:cube-outline', title: 'Built for AtlanCube®', sub: '& MegaVault®' },
];

export default function HomeHero() {
  return (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        '&::before': {
          content: '""',
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(to right, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0.38) 40%, rgba(255,255,255,0.12) 70%, rgba(255,255,255,0) 100%)',
          zIndex: 0,
        },
      }}
    >
      {/* Content */}
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          px: { xs: 3, md: 5 },
          pt: { xs: 3, md: 4 },
          pb: 2,
          position: 'relative',
          zIndex: 1,
        }}
      >
        {/* Logo */}
        <Box mb={4}>
          <img src={atlanLogo} alt="Atlan Stormwater" style={{ height: 55, width: 'auto' }} />
        </Box>

        {/* Hero text */}
        <Box mb={4}>
          <Typography
            variant="h2"
            sx={{
              fontWeight: 700,
              fontSize: { xs: '1.8rem', md: '2.4rem' },
              lineHeight: 1.2,
              mb: 2,
              fontFamily: '"Public Sans", sans-serif',
              letterSpacing: '-0.01em',
              textShadow: '0 1px 8px rgba(255,255,255,0.6)',
            }}
          >
            <Box component="span" sx={{ color: '#0B1F3A', display: 'block' }}>Stormwater</Box>
            <Box component="span" sx={{ color: '#1d3f95', display: 'block' }}>Design Platform</Box>
          </Typography>
          <Typography
            variant="body1"
            sx={{
              color: '#1a202c',
              lineHeight: 1.7,
              maxWidth: 340,
              fontSize: '0.95rem',
              fontWeight: 500,
              fontFamily: '"Public Sans", sans-serif',
            }}
          >
            Complete stormwater detention, retention,
            reuse and infiltration design platform.
            Design. Validate. Model. Report.
          </Typography>
        </Box>

        {/* Feature cards */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 1.5,
            mt: 'auto',
            mb: 2,
          }}
        >
          {features.map((f) => (
            <Box
              key={f.title}
              sx={{
                bgcolor: 'rgba(255,255,255,0.95)',
                borderRadius: 2,
                p: 2,
                color: '#001F4D',
                boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
              }}
            >
              <Icon icon={f.icon} width={32} color="#1a47b8" style={{ marginBottom: 8 }} />
              <Typography variant="subtitle2" fontWeight={700} mb={0.5} fontSize="0.82rem" color="#0d1b2a">
                {f.title}
              </Typography>
              <Typography variant="caption" color="#4a5568" lineHeight={1.4} display="block">
                {f.desc}
              </Typography>
            </Box>
          ))}
        </Box>
      </Box>

    </Box>
  );
}
