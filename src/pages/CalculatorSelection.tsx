import { Helmet } from 'react-helmet-async';
// sections
import { CalculatorSelectionView } from '../sections/project-creation';

// ----------------------------------------------------------------------

export default function CalculatorSelection() {
  return (
    <>
      <Helmet>
        <title>Calculator Selection | Atlan Stormwater</title>
        <meta name="description" content="Choose your stormwater system design calculator" />
      </Helmet>

      <CalculatorSelectionView />
    </>
  );
}