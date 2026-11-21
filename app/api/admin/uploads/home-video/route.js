import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 20 * 1024 * 1024;

export async function POST(request) {
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_FILE_SIZE + 64 * 1024) {
    return NextResponse.json({ error: "Video must be 20 MB or smaller." }, { status: 413 });
  }

  let formData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Choose a valid MP4 video." }, { status: 400 });
  }
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Choose a video to upload." }, { status: 400 });
  }
  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.json({ error: "Video must be 20 MB or smaller." }, { status: 413 });
  }
  if (file.type !== "video/mp4") {
    return NextResponse.json({ error: "Only MP4 videos are allowed." }, { status: 415 });
  }

  const contents = Buffer.from(await file.arrayBuffer());
  if (contents.length < 12 || contents.toString("ascii", 4, 8) !== "ftyp") {
    return NextResponse.json({ error: "The uploaded file does not match MP4 format." }, { status: 415 });
  }

  const fileName = `corporate-video-${randomUUID()}.mp4`;
  const directory = path.join(process.cwd(), "public", "assets", "videos");
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, fileName), contents, { flag: "wx" });
  return NextResponse.json({ url: `/assets/videos/${fileName}` }, { status: 201 });
}
