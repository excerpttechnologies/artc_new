import { NextResponse } from "next/server";
import { archiveRecord, archiveRemovedNestedItems, getAdminActor, isValidRecordId, logAdminAction } from "../../../../../../lib/adminLifecycle";
import { collections, getById, remove, update } from "../../../../../../lib/db";
import { revalidateContent } from "../../../../../../lib/revalidateContent";

export const runtime = "nodejs";

async function getParams(context) {
  const { collection, id } = await context.params;
  if (!collections.includes(collection) || ["products", "categories"].includes(collection) || !isValidRecordId(id)) {
    return null;
  }
  return { collection, id };
}

function sanitize(value, depth = 0) {
  if (depth > 8) throw new TypeError("Record is nested too deeply.");
  if (typeof value === "string") {
    const text = value.replace(/\u0000/g, "").trim();
    if (text.length > 10_000) throw new TypeError("A field is too long.");
    if (/^\s*(javascript|vbscript):/i.test(text) || /^data:text\/html/i.test(text)) {
      throw new TypeError("Unsafe URL value.");
    }
    return text;
  }
  if (Array.isArray(value)) return value.slice(0, 1000).map((item) => sanitize(item, depth + 1));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value)
      .filter(([key]) => !["__proto__", "constructor", "prototype"].includes(key))
      .slice(0, 200)
      .map(([key, item]) => [key, sanitize(item, depth + 1)]));
  }
  if (value === null || typeof value === "boolean" || typeof value === "number") return value;
  throw new TypeError("Unsupported field value.");
}

function isValidFacilitiesCarousel(carousel) {
  if (!carousel || typeof carousel !== "object" || Array.isArray(carousel)) return false;
  if (typeof carousel.enabled !== "boolean" || typeof carousel.autoplay !== "boolean" ||
      typeof carousel.pauseOnHover !== "boolean" || typeof carousel.loop !== "boolean") return false;
  if (!Number.isFinite(carousel.speed) || carousel.speed < 1 || carousel.speed > 300) return false;
  if (!Array.isArray(carousel.images) || carousel.images.length > 100) return false;
  const ids = new Set();
  return carousel.images.every((image) => {
    if (!image || typeof image !== "object" || Array.isArray(image)) return false;
    if (typeof image.id !== "string" || !image.id.trim() || ids.has(image.id)) return false;
    ids.add(image.id);
    if (typeof image.src !== "string" || !image.src.startsWith("/") || image.src.startsWith("//")) return false;
    if (typeof image.alt !== "string" || !image.alt.trim() || typeof image.visible !== "boolean") return false;
    if (typeof image.link !== "string") return false;
    return !image.link || (
      (image.link.startsWith("/") && !image.link.startsWith("//")) ||
      /^https?:\/\//i.test(image.link)
    );
  });
}

function isAssetUrl(value, allowEmpty = false) {
  return typeof value === "string" && (
    (allowEmpty && !value) ||
    (value.startsWith("/") && !value.startsWith("//")) ||
    /^https?:\/\//i.test(value)
  );
}

function isValidHomeBottom(bottom) {
  if (!bottom || typeof bottom !== "object" || Array.isArray(bottom)) return false;
  const { process, moulds, certification, video } = bottom;
  if (!process || typeof process.heading !== "string" || !Array.isArray(process.steps) || process.steps.length > 50) return false;
  const stepIds = new Set();
  const validSteps = process.steps.every((step) => {
    if (!step || typeof step !== "object" || Array.isArray(step) ||
        typeof step.id !== "string" || !step.id.trim() || stepIds.has(step.id) ||
        typeof step.title !== "string" || !step.title.trim() ||
        typeof step.subtitle !== "string" || !step.subtitle.trim() ||
        typeof step.icon !== "string" || !/^Fa[A-Za-z]+$/.test(step.icon) ||
        typeof step.color !== "string" || !/^#[0-9a-f]{6}$/i.test(step.color) ||
        typeof step.visible !== "boolean") return false;
    stepIds.add(step.id);
    return true;
  });
  if (!validSteps || !moulds || typeof moulds.heading !== "string" || !Array.isArray(moulds.items) || moulds.items.length > 100) return false;
  const mouldIds = new Set();
  const validMoulds = moulds.items.every((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item) ||
        typeof item.id !== "string" || !item.id.trim() || mouldIds.has(item.id) ||
        typeof item.title !== "string" || !item.title.trim() ||
        !isAssetUrl(item.image) || typeof item.link !== "string" ||
        !isAssetUrl(item.link, true) || typeof item.visible !== "boolean") return false;
    mouldIds.add(item.id);
    return true;
  });
  if (!validMoulds || !certification || typeof certification.heading !== "string" ||
      typeof certification.useCertificatesPageImage !== "boolean" ||
      !isAssetUrl(certification.image, true) ||
      (!certification.useCertificatesPageImage && !certification.image)) return false;
  return Boolean(
    video &&
    typeof video.heading === "string" && video.heading.trim() &&
    isAssetUrl(video.file) &&
    isAssetUrl(video.poster, true) &&
    typeof video.loop === "boolean" &&
    typeof video.muted === "boolean" &&
    typeof video.showControls === "boolean"
  );
}

function isValidHomeHighlights(highlights) {
  if (!highlights || typeof highlights !== "object" || Array.isArray(highlights) ||
      typeof highlights.enabled !== "boolean" ||
      typeof highlights.iconColor !== "string" || !/^#[0-9a-f]{6}$/i.test(highlights.iconColor) ||
      !Array.isArray(highlights.items) || highlights.items.length > 100) return false;
  const ids = new Set();
  const validItems = highlights.items.every((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item) ||
        typeof item.id !== "string" || !item.id.trim() || ids.has(item.id) ||
        typeof item.title !== "string" || !item.title.trim() ||
        typeof item.text !== "string" || !item.text.trim() ||
        typeof item.visible !== "boolean") return false;
    ids.add(item.id);
    return true;
  });
  const image = highlights.image;
  return Boolean(
    validItems &&
    image && typeof image === "object" && !Array.isArray(image) &&
    isAssetUrl(image.src) &&
    typeof image.alt === "string" && image.alt.trim() &&
    Number.isFinite(image.maxHeight) && image.maxHeight >= 1 && image.maxHeight <= 1200
  );
}

function isValidRecord(collection, value) {
  if (collection === "gallery") return Boolean(value.image && value.caption && value.category);
  if (collection === "careers") return Boolean(value.title && value.description);
  if (collection === "applications") return Boolean(value.name && value.email && value.jobTitle);
  if (collection === "enquiries") return Boolean(value.name && (value.phone || value.email));
  if (collection === "pages") {
    if (!value.title || !value.slug || !Array.isArray(value.sections)) return false;
    if (value.id === "home" && value.facilitiesCarousel && !isValidFacilitiesCarousel(value.facilitiesCarousel)) return false;
    if (value.id === "home" && value.homeBottom && !isValidHomeBottom(value.homeBottom)) return false;
    if (value.id === "home" && value.homeHighlights && !isValidHomeHighlights(value.homeHighlights)) return false;
    return true;
  }
  if (collection === "settings" && value.chatFlow) {
    const steps = value.chatFlow.steps;
    if (!Array.isArray(steps) || steps.length === 0 || steps.length > 100) return false;
    const ids = new Set();
    for (const step of steps) {
      if (!step || typeof step.id !== "string" || !step.id.trim() || ids.has(step.id) ||
          typeof step.botMessage !== "string" || !step.botMessage.trim() ||
          !["options", "text", "name", "phone", "email"].includes(step.type)) return false;
      ids.add(step.id);
      if (step.type === "options" && (!Array.isArray(step.options) || !step.options.length ||
          step.options.length > 100 || step.options.some((option) => typeof option !== "string" || !option.trim()))) return false;
      if (step.maxLength !== undefined &&
          (!Number.isInteger(step.maxLength) || step.maxLength < 1 || step.maxLength > 10000)) return false;
    }
    const firstStep = steps.find((step) => step.id === "looking-for");
    const actions = value.chatFlow.final?.actions;
    if (!firstStep || !Array.isArray(firstStep.options) || !Array.isArray(actions) || !actions.length || actions.length > 20) return false;
    const actionIds = new Set();
    return actions.every((action) => {
      if (!action || typeof action.id !== "string" || !action.id.trim() || actionIds.has(action.id) ||
          typeof action.label !== "string" || !action.label.trim() ||
          !["whatsapp", "call", "restart"].includes(action.action)) return false;
      actionIds.add(action.id);
      return true;
    });
  }
  return true;
}

export async function PATCH(request, context) {
  const actor = await getAdminActor();
  if (!actor) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const params = await getParams(context);
  if (!params) return NextResponse.json({ error: "Unknown data collection." }, { status: 404 });
  if (Number(request.headers.get("content-length") || 0) > 100_000) {
    return NextResponse.json({ error: "Record is too large." }, { status: 413 });
  }
  let changes;
  try {
    changes = sanitize(await request.json());
  } catch {
    return NextResponse.json({ error: "Invalid record update." }, { status: 400 });
  }
  if (!changes || typeof changes !== "object" || Array.isArray(changes)) {
    return NextResponse.json({ error: "A record update is required." }, { status: 400 });
  }
  const existing = await getById(params.collection, params.id);
  if (!existing) return NextResponse.json({ error: "Record not found." }, { status: 404 });
  if (!isValidRecord(params.collection, { ...existing, ...changes })) {
    return NextResponse.json({ error: "Required record fields are missing." }, { status: 400 });
  }
  delete changes.id;
  const nextRecord = { ...existing, ...changes };
  const removedItems = await archiveRemovedNestedItems(
    params.collection,
    params.id,
    existing,
    nextRecord,
    actor,
  );
  const record = await update(params.collection, params.id, changes);
  if (!record) return NextResponse.json({ error: "Record not found." }, { status: 404 });
  revalidateContent(params.collection, record);
  if (removedItems.length) {
    await logAdminAction(actor, "nested.delete", {
      collection: params.collection,
      parentId: params.id,
      count: removedItems.length,
      items: removedItems.map((item) => ({ type: item.type, name: item.name })),
    });
  }
  await logAdminAction(actor, "record.update", { collection: params.collection, id: record.id });
  return NextResponse.json({ record });
}

export async function DELETE(_request, context) {
  const actor = await getAdminActor();
  if (!actor) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const params = await getParams(context);
  if (!params) return NextResponse.json({ error: "Unknown data collection." }, { status: 404 });
  const record = await getById(params.collection, params.id);
  if (!record) return NextResponse.json({ error: "Record not found." }, { status: 404 });
  await archiveRecord(params.collection, record, actor);
  await remove(params.collection, params.id);
  revalidateContent(params.collection, record);
  await logAdminAction(actor, "record.delete", {
    collection: params.collection,
    id: record.id,
    name: record.name || record.title || record.caption || record.label || "",
  });
  return NextResponse.json({ success: true });
}
