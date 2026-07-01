import { Helmet } from 'react-helmet-async';
// sections
import { IFDDataView } from '../sections/tools';

// ----------------------------------------------------------------------

export function IFDDataScreen() {
  return (
    <>
      <Helmet>
        <title>IFD Data Management | Atlan Stormwater</title>
        <meta name="description" content="Manage IFD rainfall data for stormwater calculations" />
      </Helmet>

      <IFDDataView />
    </>
  );
}