import { revalidatePath } from "next/cache";

const publicPathsByCollection = {
  gallery: ["/Gallry"],
  careers: ["/careers"],
  pages: ["/", "/about", "/about1", "/about3", "/company-profile", "/inf", "/Client", "/certificates", "/Contact", "/product", "/Rapid", "/mould", "/mmanu", "/mtq", "/mp"],
  settings: ["/", "/about", "/about1", "/about3", "/company-profile", "/inf", "/Client", "/certificates", "/Contact", "/product", "/Rapid", "/mould", "/mmanu", "/mtq", "/mp", "/Gallry", "/careers", "/products"],
  products: ["/products"],
  categories: ["/products"],
};

export function revalidateContent(collection, record) {
  for (const pathname of publicPathsByCollection[collection] || []) {
    revalidatePath(pathname);
  }
  if (collection === "settings") revalidatePath("/products/[slug]", "page");
  if (collection === "products") {
    if (record?.slug) revalidatePath(`/products/${record.slug}`);
    revalidatePath("/products/[slug]", "page");
  }
}
