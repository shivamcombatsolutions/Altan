import { Helmet } from "react-helmet-async";
import { OrderAcceptanceView } from "../sections/engineering";

export default function OrderAcceptancePage() {
  return (
    <>
      <Helmet>
        <title>Order Acceptance | Stormwater Engineering</title>
        <meta
          name="description"
          content="Accept the commercial proposal and confirm order details"
        />
      </Helmet>

      <OrderAcceptanceView />
    </>
  );
}
