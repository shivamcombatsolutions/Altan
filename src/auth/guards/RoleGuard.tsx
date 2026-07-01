import { Box, Typography, Button } from '@mui/material';
import { useRouter } from '../../routes/hooks';
import { useAuthContext } from '../hooks/useAuthContext';
import { hasPermission, hasAnyPermission } from '../utils/security.utils';

// ----------------------------------------------------------------------

interface RoleGuardProps {
  children: React.ReactNode;
  requiredPermissions?: string[];
  requireAll?: boolean; // If true, user must have ALL permissions. If false, user needs ANY permission
  fallback?: React.ReactNode;
}

export default function RoleGuard({
  children,
  requiredPermissions = [],
  requireAll = false,
  fallback,
}: RoleGuardProps) {
  const { user } = useAuthContext();
  const router = useRouter();

  if (!user || !requiredPermissions.length) {
    return <>{children}</>;
  }

  const userPermissions = user.permissions || [];
  
  const hasAccess = requireAll
    ? requiredPermissions.every(permission => hasPermission(userPermissions, permission))
    : hasAnyPermission(userPermissions, requiredPermissions);

  if (!hasAccess) {
    if (fallback) {
      return <>{fallback}</>;
    }

    return (
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '50vh',
          textAlign: 'center',
          p: 3,
        }}
      >
        <Typography variant="h4" sx={{ mb: 2, fontWeight: 'bold' }}>
          Access Denied
        </Typography>
        
        <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
          You don't have permission to access this resource.
        </Typography>
        
        <Button
          variant="contained"
          onClick={() => router.back()}
          sx={{ minWidth: 120 }}
        >
          Go Back
        </Button>
      </Box>
    );
  }

  return <>{children}</>;
}