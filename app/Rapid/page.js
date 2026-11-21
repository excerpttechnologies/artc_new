import ContentDataPage from "../../components/ContentDataPage";
import { getPageMetadata } from "../../lib/pageMetadata";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return getPageMetadata("rapid-prototype", { title: "AR-TECHNO- CRAFT", description: "Rapid Prototype" });
}

export default function RapidPrototypePage() {
  return <ContentDataPage pageId="rapid-prototype" fallbackTitle="Rapid Prototype" fallbackImage="/assets/images/product/inner-bann/opti/rapid_protype_1.webp" />;
}
