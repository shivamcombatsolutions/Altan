import { Helmet } from "react-helmet-async";
import { ProposalPreviewView } from "../sections/engineering";

export default function ProposalPreviewPage() {
  return (
    <>
      <Helmet>
        <title>Proposal Preview | Stormwater Engineering</title>
        <meta
          name="description"
          content="Preview the commercial proposal before sending or downloading"
        />
      </Helmet>

      <ProposalPreviewView />
    </>
  );
}
