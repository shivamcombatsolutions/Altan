import { Alert, AlertTitle, Collapse, IconButton } from '@mui/material';
import { Icon } from '@iconify/react';

interface AuthAlertProps {
  open: boolean;
  severity: 'error' | 'warning' | 'info' | 'success';
  title?: string;
  message: string;
  onClose?: () => void;
  action?: React.ReactNode;
}

export default function AuthAlert({
  open,
  severity,
  title,
  message,
  onClose,
  action,
}: AuthAlertProps) {
  return (
    <Collapse in={open}>
      <Alert
        severity={severity}
        action={
          action || (onClose && (
            <IconButton
              aria-label="close"
              color="inherit"
              size="small"
              onClick={onClose}
            >
              <Icon icon="eva:close-fill" />
            </IconButton>
          ))
        }
        sx={{
          mb: 2,
          '& .MuiAlert-message': {
            width: '100%',
          },
        }}
      >
        {title && <AlertTitle>{title}</AlertTitle>}
        {message}
      </Alert>
    </Collapse>
  );
}