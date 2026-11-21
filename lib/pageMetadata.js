import { getById } from "./db";

export async function getPageMetadata(pageId, fallback) {
  const page = await getById("pages", pageId);
  return {
    title: page?.seoTitle?.trim() || fallback.title,
    description: page?.seoDescription?.trim() || fallback.description,
  };
}
