import ContentDataPage from "../../components/ContentDataPage";
import { getPageMetadata } from "../../lib/pageMetadata";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return getPageMetadata("mould-design", { title: "AR-TECHNO- CRAFT", description: "Mould Design" });
}

export default function MouldDesignPage() {
  return <ContentDataPage pageId="mould-design" fallbackTitle="Mould Design" fallbackImage="/assets/images/mould/inner-bann/opti/mould_design_1.webp" />;
}
