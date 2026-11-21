import { NextResponse } from "next/server";
import { getAdminActor, restoreTrashItem } from "../../../../../../lib/adminLifecycle";

export const runtime = "nodejs";

export async function POST(_request, context) {
  const actor = await getAdminActor();
  if (!actor) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await context.params;
  try {
    const item = await restoreTrashItem(id, actor);
    return NextResponse.json({ success: true, item: { id: item.id, name: item.name } });
  } catch (error) {
    const status = error.message === "Trash item not found." ? 404 : 400;
    return NextResponse.json({ error: error.message || "Unable to restore Trash item." }, { status });
  }
}
