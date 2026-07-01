import { Box, LinearProgress, Typography, Stack } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { getPasswordStrength } from '../../auth/utils/validation.utils';

interface PasswordStrengthIndicatorProps {
  password: string;
  showFeedback?: boolean;
}

export default function PasswordStrengthIndicator({ 
  password, 
  showFeedback = true 
}: PasswordStrengthIndicatorProps) {
  const { score, feedback } = getPasswordStrength(password);
  
  const getStrengthColor = (score: number) => {
    if (score <= 1) return 'error';
    if (score <= 2) return 'warning';
    if (score <= 3) return 'info';
    return 'success';
  };

  const getStrengthLabel = (score: number) => {
    if (score <= 1) return 'Weak';
    if (score <= 2) return 'Fair';
    if (score <= 3) return 'Good';
    return 'Strong';
  };

  if (!password) return null;

  const strengthColor = getStrengthColor(score);
  const strengthLabel = getStrengthLabel(score);
  const progress = (score / 5) * 100;

  return (
    <Box sx={{ mt: 1 }}>
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.5 }}>
        <Typography variant="caption" color="text.secondary">
          Password strength:
        </Typography>
        <Typography 
          variant="caption" 
          color={`${strengthColor}.main`}
          sx={{ fontWeight: 'medium' }}
        >
          {strengthLabel}
        </Typography>
      </Stack>
      
      <LinearProgress
        variant="determinate"
        value={progress}
        color={strengthColor}
        sx={{
          height: 4,
          borderRadius: 2,
          backgroundColor: (theme) => alpha(theme.palette.grey[500], 0.12),
        }}
      />
      
      {showFeedback && feedback.length > 0 && (
        <Box sx={{ mt: 1 }}>
          {feedback.map((item, index) => (
            <Typography
              key={index}
              variant="caption"
              color="text.secondary"
              sx={{ display: 'block', fontSize: '0.75rem' }}
            >
              • {item}
            </Typography>
          ))}
        </Box>
      )}
    </Box>
  );
}