import { Helmet } from 'react-helmet-async';
import { AdditionalStorageView } from '../sections/engineering';

export default function AdditionalStoragePage() {
  return (
    <>
      <Helmet>
        <title>Additional Storage | Stormwater Engineering</title>
        <meta name="description" content="Configure supplementary storage inputs for the selected project" />
      </Helmet>

      <AdditionalStorageView />
    </>
  );
}
