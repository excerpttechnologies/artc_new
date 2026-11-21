import { NextResponse } from "next/server";
import { create } from "../../../lib/db";
import { allowPublicSubmission } from "../../../lib/publicRateLimit";

export const runtime = "nodejs";

export async function POST(request) {
  if (!allowPublicSubmission(request)) {
    return NextResponse.json({ error: "Too many submissions. Please try again later." }, { status: 429 });
  }
  let payload;
  try { payload = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid enquiry request." }, { status: 400 });
  }
  if (payload?.website) return NextResponse.json({ success: true });

  const name = typeof payload?.name === "string" ? payload.name.trim().slice(0, 120) : "";
  const email = typeof payload?.email === "string" ? payload.email.trim().slice(0, 254) : "";
  const phone = typeof payload?.phone === "string" ? payload.phone.trim().slice(0, 30) : "";
  const subject = typeof payload?.subject === "string" ? payload.subject.trim().slice(0, 200) : "";
  const requirement = typeof payload?.requirement === "string" ? payload.requirement.trim().slice(0, 3000) : "";
  if (!name || (!phone && !email) || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) || !requirement) {
    return NextResponse.json({ error: "Enter your name, a valid contact, and an enquiry message." }, { status: 400 });
  }
  try {
    const enquiry = await create("enquiries", {
      name, email, phone, product: subject, requirement, source: "Contact form",
      status: "New", createdAt: new Date().toISOString(),
    });
    return NextResponse.json({ success: true, id: enquiry.id }, { status: 201 });
  } catch (error) {
    console.error("Unable to save contact enquiry.", error);
    return NextResponse.json({ error: "Unable to submit your enquiry right now." }, { status: 500 });
  }
}
