import CategoriesManager from "../../../../components/admin/CategoriesManager";
import { getAll } from "../../../../lib/db";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  const [categories, products] = await Promise.all([
    getAll("categories"),
    getAll("products"),
  ]);
  return <CategoriesManager initialCategories={categories} initialProducts={products} />;
}
