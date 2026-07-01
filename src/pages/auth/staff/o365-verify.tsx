import { Helmet } from 'react-helmet-async';
import O365Verification from '../../../sections/auth/staff/o365-verification';

export default function O365VerificationPage() {
  return (
    <>
      <Helmet>
        <title>Microsoft Login | Atlan Stormwater</title>
      </Helmet>

      <O365Verification />
    </>
  );
}
