import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { create, getAll } from "../../../lib/db";
import { allowPublicSubmission } from "../../../lib/publicRateLimit";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_REQUEST_SIZE = MAX_FILE_SIZE + 128 * 1024;
const RESUME_DIRECTORY = path.join(process.cwd(), "data", "resumes");
const resumeTypes = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

function text(value, maxLength) {
  return typeof value === "string" ? value.trim().replace(/\u0000/g, "").slice(0, maxLength) : "";
}

function validPhone(value) {
  const phone = value.replace(/[\s()-]/g, "").replace(/^\+?91/, "");
  return /^[6-9]\d{9}$/.test(phone);
}

function getResumeExtension(file) {
  const extension = file.name.split(".").pop()?.toLowerCase();
  return Object.prototype.hasOwnProperty.call(resumeTypes, extension) ? extension : "";
}

async function sendNotification(application, settings, resumePath) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM, SMTP_SECURE } = process.env;
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASSWORD) return false;
  const recipient = settings.email;
  if (!recipient) return false;

  const nodemailer = await import("nodemailer");
  const transport = nodemailer.default.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: SMTP_SECURE === "true",
    auth: { user: SMTP_USER, pass: SMTP_PASSWORD },
  });
  await transport.sendMail({
    from: SMTP_FROM || SMTP_USER,
    to: recipient,
    subject: `Career application: ${application.name} — ${application.jobTitle}`,
    text: [
      `Name: ${application.name}`,
      `Email: ${application.email}`,
      `Mobile: ${application.phone}`,
      `Job applied for: ${application.jobTitle}`,
      `Location: ${application.location || "—"}`,
      `Experience: ${application.experience || "—"}`,
      `Functional area: ${application.functionalArea || "—"}`,
      `Cover note: ${application.coverNote || "—"}`,
    ].join("\n"),
    attachments: [{ filename: application.resumeOriginalName, path: resumePath }],
  });
  return true;
}

export async function POST(request) {
  if (Number(request.headers.get("content-length") || 0) > MAX_REQUEST_SIZE) {
    return NextResponse.json({ error: "The application is too large." }, { status: 413 });
  }

  let form;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid application request." }, { status: 400 });
  }

  if (text(form.get("website"), 300)) return NextResponse.json({ success: true });
  if (!allowPublicSubmission(request, 5, 60 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many applications. Please try again later." }, { status: 429 });
  }

  const name = text(form.get("name"), 120);
  const email = text(form.get("email"), 254);
  const phone = text(form.get("phone"), 30);
  const jobId = text(form.get("jobId"), 200);
  const location = text(form.get("location"), 160);
  const experience = text(form.get("experience"), 80);
  const functionalArea = text(form.get("functionalArea"), 160);
  const coverNote = text(form.get("coverNote"), 5000);
  const consent = form.get("consent") === "on";
  const resume = form.get("resume");
  const fieldErrors = {};

  if (!name) fieldErrors.name = "Please enter your name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fieldErrors.email = "Enter a valid email address.";
  if (!validPhone(phone)) fieldErrors.phone = "Enter a valid 10-digit Indian mobile number.";
  if (!consent) fieldErrors.consent = "Consent is required to submit your application.";
  if (!(resume instanceof File) || resume.size === 0) fieldErrors.resume = "Please upload your resume.";
  else {
    const extension = getResumeExtension(resume);
    if (!extension || resume.size > MAX_FILE_SIZE) {
      fieldErrors.resume = "Upload a PDF, DOC or DOCX file no larger than 5 MB.";
    }
  }
  if (Object.keys(fieldErrors).length) {
    return NextResponse.json({ error: "Please correct the highlighted fields.", fieldErrors }, { status: 400 });
  }

  const openings = await getAll("careers");
  const career = jobId && jobId !== "general"
    ? openings.find((item) => item.id === jobId && item.visible !== false)
    : null;
  if (jobId && jobId !== "general" && !career) {
    return NextResponse.json({ error: "This job opening is no longer available." }, { status: 400 });
  }
  const settings = (await getAll("settings")).find((item) => item.id === "site-settings") || {};
  const jobTitle = career?.title || "General application";
  const extension = getResumeExtension(resume);
  const resumeFile = `${randomUUID()}.${extension}`;
  const resumePath = path.join(RESUME_DIRECTORY, resumeFile);
  let savedResume = false;

  try {
    await mkdir(RESUME_DIRECTORY, { recursive: true });
    const resumeBuffer = Buffer.from(await resume.arrayBuffer());
    const signatureValid = extension === "pdf"
      ? resumeBuffer.subarray(0, 5).toString("ascii") === "%PDF-"
      : extension === "doc"
        ? resumeBuffer.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]))
        : resumeBuffer.subarray(0, 2).toString("ascii") === "PK";
    if (!signatureValid) {
      return NextResponse.json({
        error: "Please upload a valid PDF, DOC or DOCX resume.",
        fieldErrors: { resume: "The selected file does not match its file type." },
      }, { status: 400 });
    }
    await writeFile(resumePath, resumeBuffer, { flag: "wx" });
    savedResume = true;
    const application = await create("applications", {
      name,
      email,
      phone,
      location,
      experience,
      functionalArea,
      consent,
      jobId: career?.id || "",
      jobTitle,
      coverNote,
      resumeFile,
      resumeOriginalName: path.basename(resume.name).slice(0, 180),
      status: "New",
      createdAt: new Date().toISOString(),
    });

    let emailSent = false;
    try {
      emailSent = await sendNotification(application, settings, resumePath);
    } catch (error) {
      console.error("Career application saved, but notification email could not be sent.", error);
    }
    return NextResponse.json({ success: true, id: application.id, emailSent }, { status: 201 });
  } catch (error) {
    if (savedResume) await unlink(resumePath).catch((cleanupError) => {
      console.error("Unable to remove an unassociated resume file.", cleanupError);
    });
    console.error("Unable to save career application.", error);
    return NextResponse.json({ error: "Unable to submit your application right now." }, { status: 500 });
  }
}
