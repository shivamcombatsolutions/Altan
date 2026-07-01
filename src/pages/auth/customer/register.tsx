import { Helmet } from 'react-helmet-async';
// sections
import CustomerRegisterView from '../../../sections/auth/customer/register-view';

// ----------------------------------------------------------------------

export default function CustomerRegisterPage() {
  return (
    <>
      <Helmet>
        <title> Customer Register | Atlan Stormwater </title>
      </Helmet>

      <CustomerRegisterView />
    </>
  );
}
