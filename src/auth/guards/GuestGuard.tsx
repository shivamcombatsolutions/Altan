import { useNavigate } from 'react-router-dom';
import { useEffect, useCallback } from 'react';
// auth
import { useAuthContext } from '../hooks/useAuthContext';
// components
import { SplashScreen } from '../../components/loading-screen';

// ----------------------------------------------------------------------

interface GuestGuardProps {
  children: React.ReactNode;
}

export default function GuestGuard({ children }: GuestGuardProps) {
  const navigate = useNavigate();
  const { authenticated, isInitialized } = useAuthContext();

  const check = useCallback(() => {
    if (authenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [authenticated, navigate]);

  useEffect(() => {
    if (isInitialized) {
      check();
    }
  }, [check, isInitialized]);

  if (!isInitialized) {
    return <SplashScreen />;
  }

  return <>{children}</>;
}
