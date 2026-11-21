import { revalidatePath } from "next/cache";
import { archiveRecord, getAdminActor, isValidRecordId, logAdminAction } from "../../../../../lib/adminLifecycle";
import { NextResponse } from "next/server";
import { create, getAll, getById, remove, update } from "../../../../../lib/db";
import { validateCategory } from "../../../../../lib/productValidation";
import { revalidateProductPages } from "../../../../../lib/revalidateProducts";

export const runtime = "nodejs";

export async function PATCH(request, { params }) {
  const actor = await getAdminActor();
  if (!actor) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  if (!isValidRecordId(id)) return NextResponse.json({ error: "Invalid category ID." }, { status: 400 });
  const existing = await getById("categories", id);
  if (!existing) return NextResponse.json({ error: "Category not found." }, { status: 404 });

  let input;
  try {
    input = { ...existing, ...(await request.json()) };
  } catch {
    return NextResponse.json({ error: "Invalid category request." }, { status: 400 });
  }
  const validation = validateCategory(input);
  if (validation.error) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }
  const categories = await getAll("categories");
  if (
    categories.some(
      (category) =>
        category.id !== id &&
        (category.slug === validation.category.slug ||
          category.name.toLowerCase() === validation.category.name.toLowerCase()),
    )
  ) {
    return NextResponse.json({ error: "A category with that name or URL already exists." }, { status: 409 });
  }

  const category = await update("categories", id, validation.category);
  const products = await getAll("products");
  revalidateProductPages(
    ...products.filter((product) => product.categoryId === id).map((product) => product.slug),
  );
  revalidatePath("/");
  await logAdminAction(actor, "category.update", { id: category.id, name: category.name });
  return NextResponse.json({ category });
}

export async function DELETE(request, { params }) {
  const actor = await getAdminActor();
  if (!actor) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  if (!isValidRecordId(id)) return NextResponse.json({ error: "Invalid category ID." }, { status: 400 });
  const existing = await getById("categories", id);
  if (!existing) return NextResponse.json({ error: "Category not found." }, { status: 404 });
  const products = (await getAll("products")).filter((product) => product.categoryId === id);
  let input = {};
  try {
    input = await request.json();
  } catch {
    if (products.length) return NextResponse.json({ error: "Choose how to handle this category's products." }, { status: 400 });
  }

  const relatedProducts = [];
  if (products.length) {
    if (input.mode === "move") {
      if (!isValidRecordId(input.targetCategoryId) || input.targetCategoryId === id) {
        return NextResponse.json({ error: "Choose a different destination category." }, { status: 400 });
      }
      const target = await getById("categories", input.targetCategoryId);
      if (!target) return NextResponse.json({ error: "Destination category not found." }, { status: 404 });
      for (const product of products) {
        await update("products", product.id, { categoryId: target.id });
        revalidateProductPages(product.slug);
      }
    } else if (input.mode === "uncategorized") {
      const categories = await getAll("categories");
      let destination = categories.find((category) => category.name.trim().toLowerCase() === "uncategorized");
      if (!destination) {
        const validation = validateCategory({ name: "Uncategorized", slug: "uncategorized", visible: true });
        if (validation.error) return NextResponse.json({ error: validation.error }, { status: 400 });
        destination = await create("categories", { ...validation.category, sortOrder: categories.length });
      }
      if (destination.id === id) return NextResponse.json({ error: "Cannot move products to the category being deleted." }, { status: 400 });
      for (const product of products) {
        await update("products", product.id, { categoryId: destination.id });
        revalidateProductPages(product.slug);
      }
    } else if (input.mode === "delete-products") {
      if (input.confirmation !== existing.name) {
        return NextResponse.json({ error: "Type the category name exactly to delete it and its products." }, { status: 400 });
      }
      relatedProducts.push(...products);
      for (const product of products) {
        await remove("products", product.id);
        revalidateProductPages(product.slug);
      }
    } else {
      return NextResponse.json({ error: "Choose how to handle this category's products." }, { status: 400 });
    }
  }
  await archiveRecord("categories", existing, actor, {
    ...(relatedProducts.length ? { metadata: { relatedProducts } } : {}),
  });
  await remove("categories", id);
  revalidateProductPages();
  revalidatePath("/");
  await logAdminAction(actor, "category.delete", {
    id,
    name: existing.name,
    productCount: products.length,
    mode: input.mode || "empty",
  });
  return NextResponse.json({ success: true });
}
