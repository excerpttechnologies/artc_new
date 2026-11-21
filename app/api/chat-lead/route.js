import { NextResponse } from "next/server";
import fallbackFlow from "../../../components/chatFlow";
import { create, getAll } from "../../../lib/db";
import { allowPublicSubmission } from "../../../lib/publicRateLimit";

export const runtime = "nodejs";

async function getFlow() {
  const settings = await getAll("settings");
  return settings.find((item) => item.id === "site-settings")?.chatFlow || fallbackFlow;
}

function validateAnswers(answers, flow) {
  if (!answers || typeof answers !== "object" || Array.isArray(answers)) return "Enquiry details are required.";
  const firstStep = flow.steps?.find((step) => step.type === "options");
  const allowedOptions = firstStep?.options || [];
  const clean = {
    lookingFor: typeof answers.lookingFor === "string" ? answers.lookingFor.trim().slice(0, 120) : "",
    productDetails: typeof answers.productDetails === "string" ? answers.productDetails.trim().slice(0, 1000) : "",
    quantity: typeof answers.quantity === "string" ? answers.quantity.trim().slice(0, 2000) : "",
    name: typeof answers.name === "string" ? answers.name.trim().slice(0, 120) : "",
    phone: typeof answers.phone === "string" ? answers.phone.replace(/\D/g, "").slice(-10) : "",
    email: typeof answers.email === "string" ? answers.email.trim().slice(0, 254) : "",
  };
  if (!allowedOptions.includes(clean.lookingFor)) return "Choose a valid enquiry category.";
  if (!clean.productDetails || !clean.quantity || !clean.name) return "Complete all required enquiry details.";
  if (!/^[6-9]\d{9}$/.test(clean.phone)) return "Enter a valid 10-digit Indian mobile number.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean.email)) return "Enter a valid email address.";
  return clean;
}

export async function POST(request) {
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 12000) {
    return NextResponse.json({ success: false, error: "Request is too large." }, { status: 413 });
  }
  let payload;
  try { payload = await request.json(); } catch {
    return NextResponse.json({ success: false, error: "Invalid JSON request." }, { status: 400 });
  }
  if (payload?.website) return NextResponse.json({ success: true });
  if (!allowPublicSubmission(request)) {
    return NextResponse.json({ success: false, error: "Too many submissions. Please try again later." }, { status: 429 });
  }
  const flow = await getFlow();
  const validation = validateAnswers(payload?.answers, flow);
  if (typeof validation === "string") {
    return NextResponse.json({ success: false, error: validation }, { status: 400 });
  }
  try {
    const enquiry = await create("enquiries", {
      ...validation,
      product: validation.lookingFor,
      requirement: `${validation.productDetails}\n${validation.quantity}`,
      source: "Chat assistant",
      status: "New",
      createdAt: new Date().toISOString(),
    });
    return NextResponse.json({ success: true, id: enquiry.id });
  } catch (error) {
    console.error("Unable to save chat enquiry.", error);
    return NextResponse.json({ success: false, error: "Unable to save your enquiry right now." }, { status: 500 });
  }
}
