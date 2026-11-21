import { NextResponse } from "next/server";
import { getAdminActor, logAdminAction } from "../../../../lib/adminLifecycle";
import { create, getAll } from "../../../../lib/db";
import { validateProduct } from "../../../../lib/productValidation";
import { revalidateProductPages } from "../../../../lib/revalidateProducts";

export const runtime = "nodejs";

export async function GET() {
  const [products, categories] = await Promise.all([
    getAll("products"),
    getAll("categories"),
  ]);
  return NextResponse.json({ products, categories }, {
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
    return NextResponse.json({ error: "Invalid product request." }, { status: 400 });
  }

  const categories = await getAll("categories");
  const validation = validateProduct(input, new Set(categories.map((category) => category.id)));
  if (validation.error) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const products = await getAll("products");
  if (products.some((product) => product.slug === validation.product.slug)) {
    return NextResponse.json({ error: "That product URL is already in use." }, { status: 409 });
  }

  const product = await create("products", validation.product);
  revalidateProductPages(product.slug);
  await logAdminAction(actor, "product.create", { id: product.id, name: product.name });
  return NextResponse.json({ product }, { status: 201 });
}
