import { getAll } from "../lib/db";

export const dynamic = "force-dynamic";

const publicPaths = [
  "/",
  "/about",
  "/about1",
  "/about3",
  "/company-profile",
  "/inf",
  "/Client",
  "/certificates",
  "/Contact",
  "/product",
  "/Rapid",
  "/mould",
  "/mmanu",
  "/mtq",
  "/mp",
  "/Gallry",
  "/careers",
  "/products",
];

export default async function sitemap() {
  const [products, categories] = await Promise.all([
    getAll("products"),
    getAll("categories"),
  ]);
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://artechnocraft.com").replace(/\/+$/, "");
  const lastModified = new Date();
  const categoryIds = new Set(categories.filter((category) => category.visible !== false).map((category) => category.id));
  const productUrls = products
    .filter((product) => product.visible !== false && categoryIds.has(product.categoryId))
    .map((product) => ({
      url: `${baseUrl}/products/${encodeURIComponent(product.slug)}`,
      lastModified,
    }));

  return [
    ...publicPaths.map((pathname) => ({ url: `${baseUrl}${pathname}`, lastModified })),
    ...productUrls,
  ];
}
