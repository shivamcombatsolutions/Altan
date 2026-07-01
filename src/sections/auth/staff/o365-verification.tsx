import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useAuthContext } from '../../../auth/hooks/useAuthContext';
import { paths } from '../../../routes/paths';
import { getAndClearSamlOAuthOrigin } from '../../../auth/utils/saml-oauth.utils';

export default function O365Verification() {
  const { o365LoginVerification } = useAuthContext();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const success = searchParams.get('success');

  useEffect(() => {
    const verify = async () => {
      const origin = getAndClearSamlOAuthOrigin();
      if (success === 'true' && token) {
        try {
          await o365LoginVerification(token);
          navigate(paths.dashboard.root, { replace: true });
        } catch {
          navigate(`${origin}?samlError=Microsoft login failed. Please try again.`, { replace: true });
        }
      } else {
        navigate(`${origin}?samlError=Microsoft sign-in was unsuccessful. Please try again.`, { replace: true });
      }
    };
    verify();
  }, [token, success, o365LoginVerification, navigate]);

  return null;
}
