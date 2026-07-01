import { useNavigate, useLocation } from 'react-router-dom';
import { useEffect, useCallback, useState } from 'react';
// routes
import { paths } from '../../routes/paths';
// auth
import { useAuthContext } from '../hooks/useAuthContext';
// components
import { SplashScreen } from '../../components/loading-screen';

// ----------------------------------------------------------------------

interface AuthGuardProps {
  children: React.ReactNode;
  requiredPermissions?: string[];
  fallbackPath?: string;
}

export default function AuthGuard({ 
  children, 
  requiredPermissions = [],
  fallbackPath 
}: AuthGuardProps) {
  const navigate = useNavigate();
  const location = useLocation();
  
  const { 
    authenticated, 
    unauthenticated, 
    loading, 
    isInitialized, 
    user 
  } = useAuthContext();
  
  const [checked, setChecked] = useState(false);

  const checkPermissions = useCallback((userPermissions: string[]) => {
    if (requiredPermissions.length === 0) return true;
    
    // Super admin has access to everything
    if (userPermissions.includes('super_admin')) return true;
    
    // Check if user has any of the required permissions
    return requiredPermissions.some(permission => 
      userPermissions.includes(permission)
    );
  }, [requiredPermissions]);

  const check = useCallback(() => {
    if (!isInitialized) {
      return; // Still initializing
    }

    if (unauthenticated) {
      // Store the attempted URL for redirect after login
      const searchParams = new URLSearchParams({ 
        returnTo: location.pathname + location.search 
      }).toString();

      const loginPath = fallbackPath || '/';
      const href = `${loginPath}?${searchParams}`;

      navigate(href, { replace: true });
      return;
    }

    if (authenticated && user) {
      // Check permissions if required
      if (requiredPermissions.length > 0) {
        const hasPermission = checkPermissions(user.permissions || []);
        
        if (!hasPermission) {
          // User doesn't have required permissions
          navigate('/unauthorized', { replace: true });
          return;
        }
      }

      // Check if email is verified (if required)
      if (user && !user.isEmailVerified) {
        navigate('/verify-email', { replace: true });
        return;
      }

      setChecked(true);
    }
  }, [
    authenticated, 
    unauthenticated, 
    isInitialized, 
    user, 
    navigate, 
    location.pathname, 
    location.search, 
    fallbackPath, 
    requiredPermissions, 
    checkPermissions
  ]);

  useEffect(() => {
    check();
  }, [check]);

  // Show loading screen while initializing or checking
  if (loading || !isInitialized || !checked) {
    return <SplashScreen />;
  }

  return <>{children}</>;
}
