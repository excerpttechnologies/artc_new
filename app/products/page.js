import ImageLightboxGrid from "../../components/ImageLightboxGrid";
import PageLayout from "../../components/PageLayout";
import { getAll } from "../../lib/db";

export const metadata = {
  title: "AR-TECHNO- CRAFT",
  description: "Products",
};

export const dynamic = "force-dynamic";

export default async function ProductsPage({ searchParams }) {
  const [params, allProducts, allCategories] = await Promise.all([
    searchParams,
    getAll("products"),
    getAll("categories"),
  ]);
  const categorySlug = typeof params?.category === "string" ? params.category : "";
  const requestedCategory = allCategories.find(
    (category) => category.slug === categorySlug && category.visible !== false,
  );
  const productsCategory = allCategories.find(
    (category) => category.slug === "products" && category.visible !== false,
  );
  const activeCategory = requestedCategory || productsCategory;
  let products;

  if (!requestedCategory) {
    const suppliedImages = [
      ...new Set(
        allProducts
          .filter((product) => product.visible !== false)
          .flatMap((product) => product.images || [])
          .filter((image) => image.startsWith("/products/")),
      ),
    ].sort((left, right) => left.localeCompare(right, undefined, { numeric: true }));

    products = suppliedImages.map((src, index) => ({
      id: `supplied-product-${index}`,
      src,
      alt: "AR Techno Craft injection moulded product",
    }));
  } else {
    products = allProducts
      .filter((product) => product.visible !== false && product.categoryId === activeCategory?.id)
      .sort((left, right) => (left.sortOrder || 0) - (right.sortOrder || 0))
      .map((product) => ({
        id: product.id,
        src: product.mainImage || product.images?.[0] || "/assets/images/product-placeholder.svg",
        alt: product.name,
      }));
  }

  return (
    <PageLayout
      title={activeCategory?.name || "Products"}
      heroImage="/products/products-hero.webp"
    >
      <ImageLightboxGrid
        className="products-grid"
        itemClassName="product-tile"
        images={products}
      />
    </PageLayout>
  );
}
