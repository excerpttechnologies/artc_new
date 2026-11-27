import ContentDataPage from "../../components/ContentDataPage";
import { getPageMetadata } from "../../lib/pageMetadata";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return getPageMetadata("mould-testing", { title: "AR-TECHNO- CRAFT", description: "Mould Testing & Qualifying" });
}

export default function MouldTestingPage() {
  return <ContentDataPage pageId="mould-testing" fallbackTitle="Mould Testing & Qualifying" fallbackImage="/assets/images/infrastructure/infrastructure-13.png" fallbackAlt="Precision injection mould plates used for testing and qualification" />;
}
