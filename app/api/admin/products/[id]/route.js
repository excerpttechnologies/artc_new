import { NextResponse } from "next/server";
import { archiveRecord, archiveRemovedProductImages, getAdminActor, isValidRecordId, logAdminAction } from "../../../../../lib/adminLifecycle";
import { revalidateProductPages } from "../../../../../lib/revalidateProducts";
import { getAll, getById, remove, update } from "../../../../../lib/db";
import { validateProduct } from "../../../../../lib/productValidation";

export const runtime = "nodejs";

export async function PATCH(request, { params }) {
  const actor = await getAdminActor();
  if (!actor) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  if (!isValidRecordId(id)) return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
  const existing = await getById("products", id);
  if (!existing) return NextResponse.json({ error: "Product not found." }, { status: 404 });

  let input;
  try {
    input = { ...existing, ...(await request.json()) };
  } catch {
    return NextResponse.json({ error: "Invalid product request." }, { status: 400 });
  }

  const categories = await getAll("categories");
  const validation = validateProduct(input, new Set(categories.map((category) => category.id)));
  if (validation.error) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const products = await getAll("products");
  if (products.some((product) => product.id !== id && product.slug === validation.product.slug)) {
    return NextResponse.json({ error: "That product URL is already in use." }, { status: 409 });
  }

  await archiveRemovedProductImages(existing, validation.product, actor);
  const product = await update("products", id, validation.product);
  revalidateProductPages(existing.slug, product.slug);
  await logAdminAction(actor, "product.update", { id: product.id, name: product.name });
  return NextResponse.json({ product });
}

export async function DELETE(_request, { params }) {
  const actor = await getAdminActor();
  if (!actor) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  if (!isValidRecordId(id)) return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
  const product = await getById("products", id);
  if (!product) return NextResponse.json({ error: "Product not found." }, { status: 404 });
  await archiveRecord("products", product, actor);
  await remove("products", id);
  revalidateProductPages(product.slug);
  await logAdminAction(actor, "product.delete", { id: product.id, name: product.name });
  return NextResponse.json({ success: true });
}
