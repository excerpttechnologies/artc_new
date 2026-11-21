import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSession } from "../../../../../lib/auth";

export const runtime = "nodejs";
const MAX_FILE_SIZE = 20 * 1024 * 1024;

export async function POST(request) {
  const sessionCookie = (await cookies()).get(ADMIN_COOKIE_NAME)?.value;
  if (!(await verifyAdminSession(sessionCookie))) {
    return NextResponse.json({ error: "Admin authentication is required." }, { status: 401 });
  }

  let formData;
  try { formData = await request.formData(); } catch {
    return NextResponse.json({ error: "Choose a valid PDF file." }, { status: 400 });
  }
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_FILE_SIZE) {
    return NextResponse.json({ error: "The brochure PDF must be no larger than 20 MB." }, { status: 413 });
  }
  if (file.type !== "application/pdf") {
    return NextResponse.json({ error: "Only PDF brochures are allowed." }, { status: 415 });
  }
  const content = Buffer.from(await file.arrayBuffer());
  if (content.subarray(0, 5).toString("ascii") !== "%PDF-") {
    return NextResponse.json({ error: "The uploaded file is not a valid PDF." }, { status: 415 });
  }
  const directory = path.join(process.cwd(), "public", "assets", "brochure");
  await mkdir(directory, { recursive: true });
  const fileName = `${randomUUID()}.pdf`;
  await writeFile(path.join(directory, fileName), content, { flag: "wx" });
  return NextResponse.json({ url: `/assets/brochure/${fileName}` }, { status: 201 });
}
