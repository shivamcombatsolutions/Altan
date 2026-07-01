import { useNavigate, useLocation, useParams } from 'react-router';

export function useRouter() {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams();

  return {
    push: (path: string, state?: unknown) => navigate(path, state ? { state } : undefined),
    replace: (path: string, state?: unknown) =>
      navigate(path, state ? { replace: true, state } : { replace: true }),
    back: () => navigate(-1),
    forward: () => navigate(1),
    pathname: location.pathname,
    search: location.search,
    hash: location.hash,
    state: location.state,
    params,
  };
}
