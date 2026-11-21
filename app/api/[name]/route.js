import { NextResponse } from "next/server";
import { readContentFile } from "../../../lib/contentFiles";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request, context) {
  const { name } = await context.params;
  try {
    const data = await readContentFile(name);
    return NextResponse.json(data, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof RangeError) {
      return NextResponse.json({ error: "Unknown content dataset." }, { status: 404 });
    }
    console.error(`Unable to read content dataset "${name}".`, error);
    return NextResponse.json({ error: "Content could not be loaded." }, { status: 500 });
  }
}
