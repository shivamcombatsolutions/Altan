import { Box } from '@mui/material';
import { HomeHero } from '../../sections/home/components';
import bgImage from '../../assets/Background.png';

// ----------------------------------------------------------------------

type HomeSplitLayoutProps = {
  children: React.ReactNode;
};

export default function HomeSplitLayout({ children }: HomeSplitLayoutProps) {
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
        {children}
      </Box>
    </Box>
  );
}