import { revalidatePath } from "next/cache";

export function revalidateProductPages(...slugs) {
  revalidatePath("/products");
  revalidatePath("/sitemap.xml");
  for (const slug of new Set(slugs.filter(Boolean))) {
    revalidatePath(`/products/${slug}`);
  }
}
