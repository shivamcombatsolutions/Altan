import { Helmet } from 'react-helmet-async';
import { CustomerListView } from '../../../sections/customers';

export default function CustomerListPage() {
  return (
    <>
      <Helmet>
        <title>Dashboard | Customers</title>
        <meta name="description" content="Manage customers created by staff" />
      </Helmet>

      <CustomerListView />
    </>
  );
}
