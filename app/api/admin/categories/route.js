import { NextResponse } from "next/server";
import { getAdminActor, logAdminAction } from "../../../../lib/adminLifecycle";
import { create, getAll } from "../../../../lib/db";
import { validateCategory } from "../../../../lib/productValidation";
import { revalidateProductPages } from "../../../../lib/revalidateProducts";

export const runtime = "nodejs";

export async function GET() {
  const [categories, products] = await Promise.all([
    getAll("categories"),
    getAll("products"),
  ]);
  return NextResponse.json({ categories, products }, {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request) {
  const actor = await getAdminActor();
  if (!actor) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  let input;
  try {
    input = await request.json();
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
        category.slug === validation.category.slug ||
        category.name.toLowerCase() === validation.category.name.toLowerCase(),
    )
  ) {
    return NextResponse.json({ error: "A category with that name or URL already exists." }, { status: 409 });
  }

  const category = await create("categories", {
    ...validation.category,
    sortOrder: categories.length,
  });
  revalidateProductPages();
  await logAdminAction(actor, "category.create", { id: category.id, name: category.name });
  return NextResponse.json({ category }, { status: 201 });
}
