import { Helmet } from 'react-helmet-async';
// sections
import HomeView from '../sections/home/home-view';

// ----------------------------------------------------------------------

export default function HomePage() {
  return (
    <>
      <Helmet>
        <title>Atlan Stormwater | Professional Engineering Calculator Suite</title>
        <meta 
          name="description" 
          content="Advanced engineering calculators for stormwater treatment, detention, retention, infiltration tanks, and hydrocarbon treatment systems." 
        />
        <meta 
          name="keywords" 
          content="stormwater, engineering, calculator, detention, retention, infiltration, hydrocarbon treatment" 
        />
      </Helmet>

      <HomeView />
    </>
  );
}