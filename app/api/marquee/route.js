import { NextResponse } from "next/server";
import { readMarqueeImages } from "../../../lib/marqueeImages";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(
      { images: await readMarqueeImages() },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Unable to read marquee image directory.", error);
    return NextResponse.json({ error: "Marquee images could not be loaded." }, { status: 500 });
  }
}
