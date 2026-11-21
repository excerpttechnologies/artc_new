import { NextResponse } from "next/server";
import { getActivityLog, getAdminActor } from "../../../../lib/adminLifecycle";

export const runtime = "nodejs";

export async function GET() {
  const actor = await getAdminActor();
  if (!actor) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  return NextResponse.json({ entries: await getActivityLog() }, {
    headers: { "Cache-Control": "no-store" },
  });
}
