import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getById } from "../../../../../../lib/db";
import { ADMIN_COOKIE_NAME, verifyAdminSession } from "../../../../../../lib/auth";

export const runtime = "nodejs";

const RESUME_DIRECTORY = path.join(process.cwd(), "data", "resumes");
const RESUME_PATTERN = /^[0-9a-f-]{36}\.(pdf|doc|docx)$/i;
const contentTypes = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

export async function GET(_request, context) {
  const token = (await cookies()).get(ADMIN_COOKIE_NAME)?.value;
  if (!(await verifyAdminSession(token))) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  const { id } = await context.params;
  const application = await getById("applications", id);
  if (!application?.resumeFile || !RESUME_PATTERN.test(application.resumeFile)) {
    return NextResponse.json({ error: "Resume not found." }, { status: 404 });
  }

  try {
    const file = await readFile(path.join(RESUME_DIRECTORY, application.resumeFile));
    const extension = application.resumeFile.split(".").pop().toLowerCase();
    const filename = path.basename(application.resumeOriginalName || `resume.${extension}`).replace(/["\r\n]/g, "_");
    return new Response(file, {
      headers: {
        "Content-Type": contentTypes[extension],
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error.code === "ENOENT") return NextResponse.json({ error: "Resume not found." }, { status: 404 });
    console.error("Unable to read a private career resume.", error);
    return NextResponse.json({ error: "Unable to download resume." }, { status: 500 });
  }
}
