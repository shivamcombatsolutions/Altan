import { Helmet } from 'react-helmet-async';
// sections
import StaffLoginView from '../../../sections/auth/staff/login-view';

// ----------------------------------------------------------------------

export default function StaffLoginPage() {
  return (
    <>
      <Helmet>
        <title> Staff Login | Atlan Stormwater </title>
      </Helmet>

      <StaffLoginView />
    </>
  );
}
