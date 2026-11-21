import ContentDataPage from "../../components/ContentDataPage";
import { getPageMetadata } from "../../lib/pageMetadata";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return getPageMetadata("product-design", { title: "AR-TECHNO- CRAFT", description: "Product Design" });
}

export default function ProductDesignPage() {
  return <ContentDataPage pageId="product-design" fallbackTitle="Product Design" fallbackImage="/assets/images/product_design_1-BCz0twBW.jpg" />;
}
