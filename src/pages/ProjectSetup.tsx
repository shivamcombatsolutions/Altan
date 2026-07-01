import { Helmet } from 'react-helmet-async';
// sections
import { ProjectSetupView } from '../sections/project-creation';

// ----------------------------------------------------------------------

export default function ProjectSetup() {
  return (
    <>
      <Helmet>
        <title>Project Setup | Atlan Stormwater</title>
        <meta name="description" content="Set up your stormwater engineering project" />
      </Helmet>

      <ProjectSetupView />
    </>
  );
}