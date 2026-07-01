import { Helmet } from 'react-helmet-async';
// sections
import ResetPasswordView from '../../sections/auth/reset-password-view';

// ----------------------------------------------------------------------

export default function ResetPasswordPage() {
  return (
    <>
      <Helmet>
        <title>Reset Password | Atlan Stormwater</title>
        <meta name="description" content="Set a new password for your Atlan Stormwater account" />
      </Helmet>

      <ResetPasswordView />
    </>
  );
}