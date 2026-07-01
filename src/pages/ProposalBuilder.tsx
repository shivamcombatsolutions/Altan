import { Helmet } from "react-helmet-async";
import { ProposalBuilderView } from "../sections/engineering";

export default function ProposalBuilderPage() {
  return (
    <>
      <Helmet>
        <title>Proposal Builder | Stormwater Engineering</title>
        <meta
          name="description"
          content="Create executive summary proposal for client presentation"
        />
      </Helmet>

      <ProposalBuilderView />
    </>
  );
}
