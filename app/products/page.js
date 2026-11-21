import ImageLightboxGrid from "../../components/ImageLightboxGrid";
import PageLayout from "../../components/PageLayout";
import { getAll } from "../../lib/db";

export const metadata = {
  title: "AR-TECHNO- CRAFT",
  description: "Products",
};

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  const [allProducts, allCategories] = await Promise.all([
    getAll("products"),
    getAll("categories"),
  ]);
  const productsCategory = allCategories.find(
    (category) => category.slug === "products" && category.visible !== false,
  );
  const products = allProducts
    .filter((product) => product.visible !== false && product.categoryId === productsCategory?.id)
    .sort((left, right) => (left.sortOrder || 0) - (right.sortOrder || 0))
    .map((product) => ({
      id: product.id,
      src: product.mainImage || product.images?.[0] || "/assets/images/product-placeholder.svg",
      alt: product.name,
    }));

  return (
    <PageLayout
      title="Products"
      heroImage="/assets/images/prod/inner-bann/opti/products_1.webp"
    >
      <ImageLightboxGrid
        className="products-grid"
        itemClassName="product-tile"
        images={products}
      />
    </PageLayout>
  );
}
