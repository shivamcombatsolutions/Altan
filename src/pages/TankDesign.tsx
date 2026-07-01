import { Helmet } from "react-helmet-async";
import { TankDesignView } from "../sections/engineering";

export default function TankDesign() {
  return (
    <>
      <Helmet>
        <title>Tank Design | Stormwater Engineering</title>
        <meta
          name="description"
          content="Interactive tank design with module selection grid"
        />
      </Helmet>

      <TankDesignView />
    </>
  );
}
