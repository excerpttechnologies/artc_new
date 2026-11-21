import ContentDataPage from "../../components/ContentDataPage";
import { getPageMetadata } from "../../lib/pageMetadata";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return getPageMetadata("mass-production", { title: "AR-TECHNO- CRAFT", description: "Mass Production" });
}

export default function MassProductionPage() {
  return <ContentDataPage pageId="mass-production" fallbackTitle="Mass Production" fallbackImage="/assets/images/mp/inner-bann/opti/mould_testing_1.webp" />;
}
