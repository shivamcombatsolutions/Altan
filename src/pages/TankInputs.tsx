import { Helmet } from "react-helmet-async";
import { TankInputsView } from "../sections/engineering";

export default function TankInputs() {
  return (
    <>
      <Helmet>
        <title>Tank Inputs | Stormwater Engineering</title>
        <meta
          name="description"
          content="Configure tank input parameters for stormwater system design"
        />
      </Helmet>

      <TankInputsView />
    </>
  );
}
