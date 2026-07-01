import { Card, CardProps, Box } from '@mui/material';
import { alpha } from '@mui/material/styles';

interface AuthCardProps extends CardProps {
  children: React.ReactNode;
  maxWidth?: number;
}

export default function AuthCard({ 
  children, 
  maxWidth = 480, 
  sx,
  ...other 
}: AuthCardProps) {
  return (
    <Card
      sx={{
        p: { xs: 3, sm: 5 },
        width: 1,
        maxWidth,
        position: 'relative',
        boxShadow: (theme) => theme.customShadows?.z24 || theme.shadows[24],
        borderRadius: 2,
        border: (theme) => `1px solid ${alpha(theme.palette.grey[500], 0.12)}`,
        backdropFilter: 'blur(6px)',
        backgroundColor: (theme) => alpha(theme.palette.background.paper, 0.9),
        ...sx,
      }}
      {...other}
    >
      <Box
        sx={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 4,
          background: (theme) => 
            `linear-gradient(90deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
          borderRadius: '8px 8px 0 0',
        }}
      />
      {children}
    </Card>
  );
}