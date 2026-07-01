import { Helmet } from 'react-helmet-async';
// sections
import GoogleVerification from '../../../sections/auth/customer/google-verification';

// ----------------------------------------------------------------------

export default function GoogleVerificationPage() {
  return (
    <>
      <Helmet>
        <title> Google Login | Atlan Stormwater </title>
      </Helmet>

      <GoogleVerification />
    </>
  );
}
