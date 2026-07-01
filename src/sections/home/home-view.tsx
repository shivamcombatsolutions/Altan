import { Box } from '@mui/material';
import { HomeHero, LoginOptionsGrid } from './components';
import { useGoogleAuthError } from '../../auth/hooks/useGoogleAuthError';
import bgImage from '../../assets/Background.png';

// ----------------------------------------------------------------------

export default function HomeView() {
  useGoogleAuthError();

  return (
    <Box
      sx={{
        height: '100vh',
        display: 'flex',
        overflow: 'hidden',
        position: 'relative',
        backgroundImage: `url(${bgImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Left panel — hero/marketing (hidden on mobile) */}
      <Box
        sx={{
          flex: '0 0 55%',
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          position: 'relative',
          zIndex: 1,
        }}
      >
        <HomeHero />
      </Box>

      {/* Right panel — login card */}
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          position: 'relative',
          zIndex: 1,
        }}
      >
        <LoginOptionsGrid />
      </Box>
    </Box>
  );
}
