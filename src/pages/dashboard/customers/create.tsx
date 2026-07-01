import { Helmet } from 'react-helmet-async';
import { CustomerCreateView } from '../../../sections/customers';

export default function CustomerCreatePage() {
  return (
    <>
      <Helmet>
        <title>Dashboard | Create Customer</title>
        <meta name="description" content="Create a customer account from the staff dashboard" />
      </Helmet>

      <CustomerCreateView />
    </>
  );
}
