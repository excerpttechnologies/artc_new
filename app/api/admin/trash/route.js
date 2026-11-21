import { NextResponse } from "next/server";
import { emptyTrash, getAdminActor, getTrashItems } from "../../../../lib/adminLifecycle";

export const runtime = "nodejs";

export async function GET() {
  const actor = await getAdminActor();
  if (!actor) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  return NextResponse.json({ items: await getTrashItems() }, {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function DELETE(request) {
  const actor = await getAdminActor();
  if (!actor) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  let input;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "A confirmation is required." }, { status: 400 });
  }
  try {
    const count = await emptyTrash(input.confirmation, actor);
    return NextResponse.json({ success: true, count });
  } catch (error) {
    return NextResponse.json({ error: error.message || "Unable to empty Trash." }, { status: 400 });
  }
}
