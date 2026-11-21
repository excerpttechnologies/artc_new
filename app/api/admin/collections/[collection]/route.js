import { NextResponse } from "next/server";
import { getAdminActor, logAdminAction } from "../../../../../lib/adminLifecycle";
import { collections, create, getAll } from "../../../../../lib/db";
import { revalidateContent } from "../../../../../lib/revalidateContent";

export const runtime = "nodejs";

const MAX_RECORD_LENGTH = 100_000;

function cleanValue(value, depth = 0) {
  if (depth > 8) throw new TypeError("Record is nested too deeply.");
  if (typeof value === "string") {
    const clean = value.replace(/\u0000/g, "").trim();
    if (clean.length > 10_000) throw new TypeError("A field is too long.");
    if (/^\s*(javascript|vbscript):/i.test(clean) || /^data:text\/html/i.test(clean)) {
      throw new TypeError("Unsafe URL value.");
    }
    return clean;
  }
  if (Array.isArray(value)) return value.slice(0, 1000).map((item) => cleanValue(item, depth + 1));
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([key]) => key !== "__proto__" && key !== "constructor" && key !== "prototype")
        .slice(0, 200)
        .map(([key, item]) => [key, cleanValue(item, depth + 1)]),
    );
  }
  if (["number", "boolean"].includes(typeof value) || value === null) return value;
  throw new TypeError("Unsupported field value.");
}

function validateRecord(collection, value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return "A record object is required.";
  }
  if (collection === "gallery" && (!value.image || !value.caption || !value.category)) {
    return "Image, caption, and category are required.";
  }
  if (collection === "careers" && (!value.title || !value.description)) {
    return "Job title and description are required.";
  }
  if (collection === "applications" && (!value.name || !value.email || !value.jobTitle)) {
    return "Name, email, and job applied for are required.";
  }
  if (collection === "enquiries" && (!value.name || (!value.phone && !value.email))) {
    return "Name and at least one contact method are required.";
  }
  if (collection === "pages" && (!value.title || !value.slug || !Array.isArray(value.sections))) {
    return "Page title, slug, and a sections array are required.";
  }
  if (collection === "settings" && value.chatFlow) {
    const firstStep = value.chatFlow.steps?.find((step) => step.id === "looking-for");
    if (!Array.isArray(value.chatFlow.steps) || !firstStep || !Array.isArray(firstStep.options) || !firstStep.options.length) {
      return "Chat flow requires a looking-for step with at least one option.";
    }
    if (!value.chatFlow.final?.actions || !Array.isArray(value.chatFlow.final.actions)) {
      return "Chat flow requires final actions.";
    }
  }
  return null;
}

export async function GET(_request, context) {
  const { collection } = await context.params;
  if (!collections.includes(collection)) {
    return NextResponse.json({ error: "Unknown data collection." }, { status: 404 });
  }
  return NextResponse.json({ records: await getAll(collection) }, {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request, context) {
  const actor = await getAdminActor();
  if (!actor) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { collection } = await context.params;
  if (!collections.includes(collection) || ["products", "categories"].includes(collection)) {
    return NextResponse.json({ error: "This collection cannot be edited here." }, { status: 404 });
  }
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_RECORD_LENGTH) {
    return NextResponse.json({ error: "Record is too large." }, { status: 413 });
  }
  let input;
  try {
    input = cleanValue(await request.json());
  } catch (error) {
    return NextResponse.json({ error: error.message || "Invalid record." }, { status: 400 });
  }
  const validationError = validateRecord(collection, input);
  if (validationError) return NextResponse.json({ error: validationError }, { status: 400 });
  const created = await create(collection, input);
  revalidateContent(collection, created);
  await logAdminAction(actor, "record.create", { collection, id: created.id, name: created.name || created.title || created.caption || created.label || "" });
  return NextResponse.json({ record: created }, { status: 201 });
}
