import { useEffect } from 'react';
import { useSearchParams } from 'react-router';
import { toast } from 'sonner';

export function useGoogleAuthError() {
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    const error = searchParams.get('googleError');
    if (!error) return;

    toast.error(error);

    const next = new URLSearchParams(searchParams);
    next.delete('googleError');
    setSearchParams(next, { replace: true });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
