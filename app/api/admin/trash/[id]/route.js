import { NextResponse } from "next/server";
import { getAdminActor, permanentlyDeleteTrashItem } from "../../../../../lib/adminLifecycle";

export const runtime = "nodejs";

export async function DELETE(request, context) {
  const actor = await getAdminActor();
  if (!actor) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await context.params;
  let input;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Type the item name to confirm permanent deletion." }, { status: 400 });
  }
  try {
    const item = await permanentlyDeleteTrashItem(id, input.confirmation, actor);
    return NextResponse.json({ success: true, item: { id: item.id, name: item.name } });
  } catch (error) {
    const status = error.message === "Trash item not found." ? 404 : 400;
    return NextResponse.json({ error: error.message || "Unable to delete Trash item." }, { status });
  }
}
