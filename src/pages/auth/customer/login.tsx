import { Helmet } from 'react-helmet-async';
// sections
import CustomerLoginView from '../../../sections/auth/customer/login-view';

// ----------------------------------------------------------------------

export default function CustomerLoginPage() {
  return (
    <>
      <Helmet>
        <title> Customer Login | Atlan Stormwater </title>
      </Helmet>

      <CustomerLoginView />
    </>
  );
}
