import { NextResponse } from "next/server";
import { appendChatEnquiryMessage } from "../../../../lib/db";
import { allowPublicSubmission } from "../../../../lib/publicRateLimit";

export const runtime = "nodejs";

const MAX_BODY_LENGTH = 12_000;
const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function cleanText(value, maxLength) {
  if (typeof value !== "string") return "";
  return value
    .replace(/\u0000/g, "")
    .replace(/<[^>]*>/g, " ")
    .trim()
    .slice(0, maxLength)
    .trim();
}

function extractEmail(text) {
  return text.match(EMAIL_PATTERN)?.[0] || "";
}

function extractPhone(text) {
  const candidates = text.match(/\+?\d[\d\s().-]{5,}\d/g) || [];
  return candidates.find((candidate) => {
    const digitCount = candidate.replace(/\D/g, "").length;
    return digitCount >= 7 && digitCount <= 15;
  })?.trim() || "";
}

function getPagePath(value, requestUrl) {
  const pageUrl = new URL(value, requestUrl);
  if (pageUrl.origin !== requestUrl.origin) return null;
  return `${pageUrl.pathname}${pageUrl.search}`.slice(0, 2048);
}

export async function POST(request) {
  if (!allowPublicSubmission(request, 20, 60 * 1000, "chat-messages")) {
    return NextResponse.json({ error: "Too many messages. Please try again later." }, { status: 429 });
  }

  let payload;
  try {
    const body = await request.text();
    if (body.length > MAX_BODY_LENGTH) {
      return NextResponse.json({ error: "Message request is too large." }, { status: 413 });
    }
    payload = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: "Invalid chat message request." }, { status: 400 });
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return NextResponse.json({ error: "A chat message is required." }, { status: 400 });
  }
  if (typeof payload.website === "string" && payload.website.trim()) {
    return NextResponse.json({ success: true });
  }

  const sessionId = typeof payload.sessionId === "string" ? payload.sessionId.trim() : "";
  const role = payload.role;
  const text = cleanText(payload.text, 1000);
  if (!UUID_PATTERN.test(sessionId) || !["visitor", "assistant"].includes(role) || !text) {
    return NextResponse.json({ error: "A valid chat session and non-empty message are required." }, { status: 400 });
  }

  const requestUrl = new URL(request.url);
  let pageUrl;
  try {
    pageUrl = getPagePath(
      typeof payload.pageUrl === "string" ? payload.pageUrl : "/",
      requestUrl,
    );
  } catch {
    return NextResponse.json({ error: "The page URL is invalid." }, { status: 400 });
  }
  if (!pageUrl) {
    return NextResponse.json({ error: "The page URL must belong to this site." }, { status: 400 });
  }

  let contact = { name: "", phone: "", email: "", product: "" };
  if (role === "visitor") {
    const suppliedEmail = cleanText(payload.email, 254);
    const email = suppliedEmail.match(EMAIL_PATTERN)?.[0] || extractEmail(text);
    const suppliedPhone = cleanText(payload.phone, 30);
    const suppliedPhoneDigits = suppliedPhone.replace(/\D/g, "");
    const phone = /^\+?[\d\s().-]+$/.test(suppliedPhone) &&
      suppliedPhoneDigits.length >= 7 &&
      suppliedPhoneDigits.length <= 15
      ? suppliedPhone
      : extractPhone(text);
    contact = {
      name: cleanText(payload.name, 120),
      phone,
      email,
      product: cleanText(payload.product, 120),
    };
  }

  try {
    const enquiry = await appendChatEnquiryMessage({
      sessionId,
      role,
      text,
      time: new Date().toISOString(),
      pageUrl,
      ...contact,
    });
    return NextResponse.json({ success: true, id: enquiry?.id || null });
  } catch (error) {
    console.error("Unable to save a chat message to enquiries.", error);
    return NextResponse.json({ error: "Unable to save your message right now." }, { status: 500 });
  }
}
