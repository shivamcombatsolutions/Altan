import { Helmet } from 'react-helmet-async';
import { ReportsView } from '../sections/engineering';

export default function ReportsPage() {
  return (
    <>
      <Helmet>
        <title>Reports | Stormwater Engineering</title>
        <meta name="description" content="Review and package engineering report outputs for the current project" />
      </Helmet>

      <ReportsView />
    </>
  );
}
