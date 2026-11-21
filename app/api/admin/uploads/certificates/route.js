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
  ["application/pdf", { extension: "pdf", signature: (buffer) => buffer.toString("ascii", 0, 5) === "%PDF-" }],
]);

export async function POST(request) {
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_FILE_SIZE + 64 * 1024) {
    return NextResponse.json({ error: "Certificate files must be 5 MB or smaller." }, { status: 413 });
  }

  let formData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Choose a valid certificate file." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Choose a certificate file to upload." }, { status: 400 });
  }
  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.json({ error: "Certificate files must be 5 MB or smaller." }, { status: 413 });
  }

  const type = allowedTypes.get(file.type);
  if (!type) {
    return NextResponse.json({ error: "Only JPG, PNG, WebP, or PDF files are allowed." }, { status: 415 });
  }

  const contents = Buffer.from(await file.arrayBuffer());
  if (!type.signature(contents)) {
    return NextResponse.json({ error: "The uploaded file does not match its file type." }, { status: 415 });
  }

  const fileName = `${randomUUID()}.${type.extension}`;
  const uploadDirectory = path.join(process.cwd(), "public", "uploads", "certificates");
  await mkdir(uploadDirectory, { recursive: true });
  await writeFile(path.join(uploadDirectory, fileName), contents, { flag: "wx" });
  return NextResponse.json({ url: `/uploads/certificates/${fileName}` }, { status: 201 });
}
