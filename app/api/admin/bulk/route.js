import { NextResponse } from "next/server";
import { getAdminActor, isValidRecordId, archiveRecord, logAdminAction } from "../../../../lib/adminLifecycle";
import { getAll, getById, remove, update } from "../../../../lib/db";
import { revalidateContent } from "../../../../lib/revalidateContent";
import { revalidateProductPages } from "../../../../lib/revalidateProducts";

export const runtime = "nodejs";

const allowedCollections = new Set(["products", "gallery", "enquiries", "applications"]);

export async function POST(request) {
  const actor = await getAdminActor();
  if (!actor) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  let input;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid bulk action." }, { status: 400 });
  }

  const { collection, action, ids, categoryId } = input || {};
  if (!allowedCollections.has(collection)) {
    return NextResponse.json({ error: "Unknown or unsupported collection." }, { status: 404 });
  }
  if (!["delete", "hide", "show", "move"].includes(action)) {
    return NextResponse.json({ error: "Unknown bulk action." }, { status: 400 });
  }
  if (!Array.isArray(ids) || ids.length < 1 || ids.length > 100 ||
      ids.some((id) => !isValidRecordId(id)) || new Set(ids).size !== ids.length) {
    return NextResponse.json({ error: "Select between 1 and 100 valid, unique records." }, { status: 400 });
  }
  if (action === "move" && collection !== "products") {
    return NextResponse.json({ error: "Only products can be moved to a category." }, { status: 400 });
  }
  const records = await Promise.all(ids.map((id) => getById(collection, id)));
  if (records.some((record) => !record)) {
    return NextResponse.json({ error: "One or more selected records no longer exist." }, { status: 404 });
  }

  let targetCategory;
  if (action === "move") {
    if (!isValidRecordId(categoryId)) {
      return NextResponse.json({ error: "Choose a valid destination category." }, { status: 400 });
    }
    targetCategory = await getById("categories", categoryId);
    if (!targetCategory) return NextResponse.json({ error: "Destination category not found." }, { status: 404 });
  }

  try {
    for (const record of records) {
      if (action === "delete") {
        await archiveRecord(collection, record, actor);
        await remove(collection, record.id);
        if (collection === "products") revalidateProductPages(record.slug);
        else revalidateContent(collection, record);
      } else {
        const changes = action === "move"
          ? { categoryId: targetCategory.id }
          : { visible: action === "show" };
        const updated = await update(collection, record.id, changes);
        if (collection === "products") revalidateProductPages(record.slug, updated?.slug);
        else revalidateContent(collection, updated);
      }
    }
    await logAdminAction(actor, `bulk.${action}`, {
      collection,
      count: records.length,
      ids,
      ...(targetCategory ? { categoryId: targetCategory.id } : {}),
    });
    return NextResponse.json({ success: true, count: records.length });
  } catch (error) {
    return NextResponse.json({ error: error.message || "The bulk action could not be completed." }, { status: 500 });
  }
}
