import { Helmet } from 'react-helmet-async';
import { DesignDetails3DView } from '../sections/engineering';

export default function DesignDetails3DPage() {
  return (
    <>
      <Helmet>
        <title>3D Tank Design | Stormwater Engineering</title>
        <meta name="description" content="Review the assembled 3D AtlanCube tank design and material takeoff" />
      </Helmet>

      <DesignDetails3DView />
    </>
  );
}
