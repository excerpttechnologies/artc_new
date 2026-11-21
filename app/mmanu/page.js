import ContentDataPage from "../../components/ContentDataPage";
import { getPageMetadata } from "../../lib/pageMetadata";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return getPageMetadata("mould-manufacturing", { title: "AR-TECHNO- CRAFT", description: "Mould manufacturing" });
}

export default function MouldManufacturingPage() {
  return <ContentDataPage pageId="mould-manufacturing" fallbackTitle="Mould manufacturing" fallbackImage="/assets/images/mmanu/inner-bann/opti/mould_manufacturing_1.webp" />;
}
