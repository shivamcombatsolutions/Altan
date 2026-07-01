import { Helmet } from 'react-helmet-async';
import { ValidationHydrographView } from '../sections/engineering';

export default function CombinedValidationHydrographPage() {
  return (
    <>
      <Helmet>
        <title>Validation & Hydrograph | Stormwater Engineering</title>
        <meta name="description" content="Validate design storage against hydrograph results" />
      </Helmet>

      <ValidationHydrographView />
    </>
  );
}
