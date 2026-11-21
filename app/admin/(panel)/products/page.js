import ProductsManager from "../../../../components/admin/ProductsManager";
import { getAll } from "../../../../lib/db";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage({ searchParams }) {
  const search = await searchParams;
  const [products, categories] = await Promise.all([
    getAll("products"),
    getAll("categories"),
  ]);
  return <ProductsManager initialProducts={products} initialCategories={categories} initialOpenAdd={search?.add === "1"} />;
}
