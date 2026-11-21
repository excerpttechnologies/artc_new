import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const allowedTypes = new Map([
  ["image/jpeg", { extension: "jpg", signature: (buffer) => buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff }],
  ["image/png", { extension: "png", signature: (buffer) => buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) }],
  ["image/webp", { extension: "webp", signature: (buffer) => buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP" }],
]);

export async function POST(request) {
  let formData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Choose one or more valid images." }, { status: 400 });
  }
  const files = formData.getAll("files");
  if (!files.length || files.length > 20) {
    return NextResponse.json({ error: "Choose between 1 and 20 images." }, { status: 400 });
  }
  const directory = path.join(process.cwd(), "public", "uploads", "gallery");
  await mkdir(directory, { recursive: true });
  const urls = [];
  for (const file of files) {
    if (!(file instanceof File) || file.size === 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: "Each image must be smaller than 5 MB." }, { status: 413 });
    }
    const type = allowedTypes.get(file.type);
    if (!type) return NextResponse.json({ error: "Only JPG, PNG, and WebP images are allowed." }, { status: 415 });
    const contents = Buffer.from(await file.arrayBuffer());
    if (!type.signature(contents)) {
      return NextResponse.json({ error: "An uploaded image did not match its file type." }, { status: 415 });
    }
    const fileName = `${randomUUID()}.${type.extension}`;
    await writeFile(path.join(directory, fileName), contents, { flag: "wx" });
    urls.push(`/uploads/gallery/${fileName}`);
  }
  return NextResponse.json({ urls }, { status: 201 });
}
