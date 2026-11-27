import ContentDataPage from "../../components/ContentDataPage";
import ToolLabBanner from "../../components/ToolLabBanner";
import { getPageMetadata } from "../../lib/pageMetadata";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return getPageMetadata("rapid-prototype", { title: "AR-TECHNO- CRAFT", description: "Rapid Prototype" });
}

export default function RapidPrototypePage() {
  return (
    <ContentDataPage
      pageId="rapid-prototype"
      fallbackTitle="Rapid Prototype"
      fallbackImage="/assets/images/cnc1.webp"
      fallbackAlt="CNC machine used for precision tooling and prototyping"
    >
      <ToolLabBanner />
    </ContentDataPage>
  );
}
