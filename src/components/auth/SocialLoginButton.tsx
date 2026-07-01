import { Button, ButtonProps } from '@mui/material';
import { Icon } from '@iconify/react';

interface SocialLoginButtonProps extends Omit<ButtonProps, 'startIcon'> {
  provider: 'google' | 'microsoft' | 'github';
  loading?: boolean;
}

const providerConfig = {
  google: {
    icon: 'logos:google-icon',
    label: 'Continue with Google',
    color: '#4285f4',
  },
  microsoft: {
    icon: 'logos:microsoft-icon',
    label: 'Continue with Microsoft',
    color: '#00a1f1',
  },
  github: {
    icon: 'logos:github-icon',
    label: 'Continue with GitHub',
    color: '#333',
  },
};

export default function SocialLoginButton({
  provider,
  loading = false,
  children,
  ...other
}: SocialLoginButtonProps) {
  const config = providerConfig[provider];

  return (
    <Button
      fullWidth
      size="large"
      variant="outlined"
      color="inherit"
      disabled={loading}
      startIcon={
        loading ? (
          <Icon icon="eos-icons:loading" width={20} />
        ) : (
          <Icon icon={config.icon} width={20} />
        )
      }
      sx={{
        py: 1.5,
        fontSize: '1rem',
        fontWeight: 'medium',
        borderColor: (theme) => theme.palette.divider,
        color: 'text.primary',
        '&:hover': {
          bgcolor: (theme) => theme.palette.action.hover,
          borderColor: config.color,
        },
        '&:disabled': {
          opacity: 0.6,
        },
      }}
      {...other}
    >
      {children || config.label}
    </Button>
  );
}