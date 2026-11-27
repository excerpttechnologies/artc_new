import ContentDataPage from "../../components/ContentDataPage";
import { getPageMetadata } from "../../lib/pageMetadata";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return getPageMetadata("product-design", { title: "AR-TECHNO- CRAFT", description: "Product Design" });
}

const productDesignImage = "/moulds/thumbs/mould-03-3d-design.webp";

export default function ProductDesignPage() {
  return <ContentDataPage pageId="product-design" fallbackTitle="Product Design" fallbackImage={productDesignImage} />;
}
