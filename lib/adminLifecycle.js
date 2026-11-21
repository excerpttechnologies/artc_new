import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { collections, getAll, getById, remove, restoreRecord, update } from "./db";
import { ADMIN_COOKIE_NAME, verifyAdminSession } from "./auth";
import { revalidateContent } from "./revalidateContent";
import { revalidateProductPages } from "./revalidateProducts";

const DATA_DIRECTORY = path.join(process.cwd(), "data");
const TRASH_DIRECTORY = path.join(DATA_DIRECTORY, "trash");
const TRASH_FILE = path.join(TRASH_DIRECTORY, "items.json");
const AUDIT_FILE = path.join(DATA_DIRECTORY, "audit-log.json");
const retentionMs = 30 * 24 * 60 * 60 * 1000;
const fileQueues = new Map();

export function isValidRecordId(id) {
  return typeof id === "string" && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,199}$/.test(id);
}

export async function getAdminActor() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSession(token);
}

async function readArray(filePath) {
  try {
    const value = JSON.parse(await readFile(filePath, "utf8"));
    if (!Array.isArray(value)) throw new Error(`Expected an array in ${filePath}.`);
    return value;
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

async function writeArray(filePath, records) {
  await mkdir(path.dirname(filePath), { recursive: true });
  const temporaryPath = `${filePath}.${process.pid}.${randomUUID()}.tmp`;
  await writeFile(temporaryPath, `${JSON.stringify(records, null, 2)}\n`, "utf8");
  await rename(temporaryPath, filePath);
}

function serializeFile(filePath, operation) {
  const previous = fileQueues.get(filePath) || Promise.resolve();
  const current = previous.catch(() => {}).then(operation);
  fileQueues.set(filePath, current.catch(() => {}));
  return current;
}

export async function logAdminAction(actor, what, details = {}) {
  const entry = {
    id: randomUUID(),
    who: actor?.username || "system",
    what,
    when: new Date().toISOString(),
    details,
  };
  await serializeFile(AUDIT_FILE, async () => {
    const entries = await readArray(AUDIT_FILE);
    entries.push(entry);
    await writeArray(AUDIT_FILE, entries.slice(-5000));
  });
  return entry;
}

function valueName(value) {
  if (typeof value === "string") return value.slice(0, 180);
  if (!value || typeof value !== "object") return "Untitled item";
  for (const key of ["name", "title", "label", "caption", "botMessage", "heading", "slug"]) {
    if (typeof value[key] === "string" && value[key].trim()) return value[key].trim().slice(0, 180);
  }
  return "Untitled item";
}

export async function archiveRecord(collection, record, actor, options = {}) {
  if (!collections.includes(collection) || !record || !isValidRecordId(record.id)) {
    throw new TypeError("A valid collection and record are required for Trash.");
  }
  await purgeExpiredTrash();
  const entry = {
    id: randomUUID(),
    collection,
    type: options.type || collection.replace(/s$/, ""),
    name: options.name || valueName(record),
    record,
    deletedAt: new Date().toISOString(),
    deletedBy: actor?.username || "system",
    ...options.metadata,
  };
  await serializeFile(TRASH_FILE, async () => {
    const entries = await readArray(TRASH_FILE);
    entries.push(entry);
    await writeArray(TRASH_FILE, entries);
  });
  return entry;
}

function identity(value) {
  if (value === null || typeof value !== "object") {
    return { kind: "value", value: JSON.stringify(value) };
  }
  for (const field of ["id", "slug", "name", "label", "title", "heading", "caption", "image", "href", "url"]) {
    if (typeof value[field] === "string" && value[field]) {
      return { kind: "field", field, value: value[field] };
    }
  }
  return null;
}

function sameIdentity(left, right) {
  const leftIdentity = identity(left);
  const rightIdentity = identity(right);
  return Boolean(leftIdentity && rightIdentity &&
    leftIdentity.kind === rightIdentity.kind &&
    leftIdentity.field === rightIdentity.field &&
    leftIdentity.value === rightIdentity.value);
}

function sameShape(left, right) {
  if (Array.isArray(left) || Array.isArray(right)) return Array.isArray(left) && Array.isArray(right);
  if (left && typeof left === "object" && right && typeof right === "object") {
    return Object.keys(left).sort().join("|") === Object.keys(right).sort().join("|");
  }
  return typeof left === typeof right;
}

function selectorFor(value, index) {
  const itemIdentity = identity(value);
  return itemIdentity ? { ...itemIdentity } : { kind: "index", index };
}

function sectionTypeAtPath(pathParts) {
  const pathText = pathParts.filter((part) => typeof part === "string").join(".").toLowerCase();
  if (pathText.includes("chatflow.steps")) return "chat-flow-step";
  if (pathText.includes("sociallinks")) return "social-link";
  if (pathText.includes("topbar.links") || pathText.includes("topbarlinks")) return "top-bar-link";
  if (pathText.includes("footerquicklinks")) return "footer-link";
  if (pathText.includes("images")) return "product-image";
  if (pathText.includes("certificates")) return "certificate";
  if (pathText.includes("sections")) return pathParts.length === 1 ? "page-section" : "page-section-item";
  return "website-content-item";
}

function collectRemovedArrays(oldValue, newValue, collection, parentId, pathParts = [], removed = []) {
  if (Array.isArray(oldValue) && Array.isArray(newValue)) {
    const matchedNew = new Set();
    const matches = new Map();
    oldValue.forEach((oldItem, oldIndex) => {
      const newIndex = newValue.findIndex((newItem, candidateIndex) =>
        !matchedNew.has(candidateIndex) && sameIdentity(oldItem, newItem));
      if (newIndex !== -1) {
        matches.set(oldIndex, newIndex);
        matchedNew.add(newIndex);
      }
    });
    oldValue.forEach((oldItem, oldIndex) => {
      if (matches.has(oldIndex)) return;
      const candidate = newValue[oldIndex];
      if (candidate !== undefined && !matchedNew.has(oldIndex) && sameShape(oldItem, candidate)) {
        matches.set(oldIndex, oldIndex);
        matchedNew.add(oldIndex);
      }
    });
    oldValue.forEach((oldItem, oldIndex) => {
      const newIndex = matches.get(oldIndex);
      if (newIndex === undefined) {
        removed.push({
          collection,
          type: sectionTypeAtPath(pathParts),
          name: valueName(oldItem),
          record: oldItem,
          parentCollection: collection,
          parentId,
          arrayPath: pathParts,
          index: oldIndex,
        });
        return;
      }
      collectRemovedArrays(
        oldItem,
        newValue[newIndex],
        collection,
        parentId,
        [...pathParts, selectorFor(oldItem, oldIndex)],
        removed,
      );
    });
    return removed;
  }
  if (oldValue && newValue && typeof oldValue === "object" && typeof newValue === "object" &&
      !Array.isArray(oldValue) && !Array.isArray(newValue)) {
    for (const [key, oldChild] of Object.entries(oldValue)) {
      if (Object.prototype.hasOwnProperty.call(newValue, key)) {
        collectRemovedArrays(oldChild, newValue[key], collection, parentId, [...pathParts, key], removed);
      }
    }
  }
  return removed;
}

export async function archiveRemovedNestedItems(collection, parentId, previousRecord, nextRecord, actor) {
  if (!["pages", "settings"].includes(collection)) return [];
  const removed = collectRemovedArrays(previousRecord, nextRecord, collection, parentId);
  if (!removed.length) return [];
  await purgeExpiredTrash();
  const entries = removed.map((item) => ({
    id: randomUUID(),
    ...item,
    deletedAt: new Date().toISOString(),
    deletedBy: actor?.username || "system",
  }));
  await serializeFile(TRASH_FILE, async () => {
    const current = await readArray(TRASH_FILE);
    await writeArray(TRASH_FILE, [...current, ...entries]);
  });
  return entries;
}

export async function archiveRemovedProductImages(previousProduct, nextProduct, actor) {
  const previousImages = Array.isArray(previousProduct?.images) ? previousProduct.images : [];
  const nextImages = Array.isArray(nextProduct?.images) ? nextProduct.images : [];
  const remaining = new Set(nextImages);
  const removed = [];
  previousImages.forEach((image, index) => {
    if (typeof image !== "string" || remaining.has(image)) return;
    removed.push({
      id: randomUUID(),
      collection: "products",
      type: "product-image",
      name: path.basename(image) || "Product image",
      record: image,
      parentCollection: "products",
      parentId: previousProduct.id,
      arrayPath: ["images"],
      index,
      deletedAt: new Date().toISOString(),
      deletedBy: actor?.username || "system",
    });
  });
  if (!removed.length) return [];
  await purgeExpiredTrash();
  await serializeFile(TRASH_FILE, async () => {
    const current = await readArray(TRASH_FILE);
    await writeArray(TRASH_FILE, [...current, ...removed]);
  });
  return removed;
}

function collectProductUploadPaths(value, paths = new Set()) {
  if (typeof value === "string") {
    const match = value.match(/^\/uploads\/products\/([A-Za-z0-9._-]+)$/);
    if (match) paths.add(match[1]);
  } else if (Array.isArray(value)) {
    value.forEach((entry) => collectProductUploadPaths(entry, paths));
  } else if (value && typeof value === "object") {
    Object.values(value).forEach((entry) => collectProductUploadPaths(entry, paths));
  }
  return paths;
}

async function removeUnusedProductUploads(removedEntries, remainingEntries) {
  const activeProducts = await getAll("products");
  const retained = new Set();
  for (const product of activeProducts) collectProductUploadPaths(product, retained);
  for (const item of remainingEntries) {
    collectProductUploadPaths(item.record, retained);
    collectProductUploadPaths(item.relatedProducts, retained);
  }
  const candidates = new Set();
  for (const item of removedEntries) {
    collectProductUploadPaths(item.record, candidates);
    collectProductUploadPaths(item.relatedProducts, candidates);
  }
  for (const fileName of candidates) {
    if (retained.has(fileName)) continue;
    const filePath = path.join(process.cwd(), "public", "uploads", "products", fileName);
    try {
      await unlink(filePath);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
}

export async function purgeExpiredTrash() {
  const now = Date.now();
  const { removed, remaining } = await serializeFile(TRASH_FILE, async () => {
    const items = await readArray(TRASH_FILE);
    const expired = [];
    const retained = [];
    for (const item of items) {
      const deletedAt = Date.parse(item.deletedAt || "");
      if (Number.isFinite(deletedAt) && now - deletedAt >= retentionMs) expired.push(item);
      else retained.push(item);
    }
    if (expired.length) await writeArray(TRASH_FILE, retained);
    return { removed: expired, remaining: retained };
  });
  if (removed.length) {
    await removeUnusedProductUploads(removed, remaining);
    for (const item of removed) {
      await logAdminAction(null, "trash.auto-purge", { id: item.id, type: item.type, name: item.name });
    }
  }
  return removed.length;
}

export async function getTrashItems() {
  await purgeExpiredTrash();
  return readArray(TRASH_FILE);
}

async function resolveNestedArray(record, arrayPath) {
  let current = record;
  for (const part of arrayPath) {
    if (typeof part === "string") {
      if (["__proto__", "constructor", "prototype"].includes(part)) {
        throw new Error("The stored restore path is invalid.");
      }
      if (!current || typeof current !== "object") throw new Error("The restore location no longer exists.");
      if (current[part] === undefined && part === arrayPath[arrayPath.length - 1]) current[part] = [];
      current = current[part];
      continue;
    }
    if (!part || typeof part !== "object" ||
        !["field", "index", "value"].includes(part.kind) ||
        (part.kind === "index" && (!Number.isInteger(part.index) || part.index < 0)) ||
        (part.kind === "field" && (typeof part.field !== "string" ||
          ["__proto__", "constructor", "prototype"].includes(part.field)))) {
      throw new Error("The stored restore path is invalid.");
    }
    if (!Array.isArray(current)) throw new Error("The restore location no longer exists.");
    const index = part.kind === "index"
      ? part.index
      : current.findIndex((value) => part.kind === "value"
        ? { kind: "value", value: JSON.stringify(value) }.value === part.value
        : value && typeof value === "object" && value[part.field] === part.value);
    if (index < 0 || !current[index]) throw new Error("The parent section no longer exists.");
    current = current[index];
  }
  if (!Array.isArray(current)) throw new Error("The restore location is not a list.");
  return current;
}

async function restoreNested(item) {
  const parent = await getById(item.parentCollection, item.parentId);
  if (!parent) throw new Error("The parent record no longer exists.");
  const updatedParent = JSON.parse(JSON.stringify(parent));
  const target = await resolveNestedArray(updatedParent, item.arrayPath);
  if (target.some((value) => JSON.stringify(value) === JSON.stringify(item.record))) {
    throw new Error("This item is already present in its parent.");
  }
  target.splice(Math.max(0, Math.min(item.index, target.length)), 0, item.record);
  const updated = await update(item.parentCollection, item.parentId, updatedParent);
  if (!updated) throw new Error("The parent record no longer exists.");
  revalidateContent(item.parentCollection, updated);
}

export async function restoreTrashItem(id, actor) {
  if (!isValidRecordId(id)) throw new TypeError("A valid Trash item ID is required.");
  const items = await getTrashItems();
  const item = items.find((entry) => entry.id === id);
  if (!item) throw new Error("Trash item not found.");
  if (item.parentCollection) {
    if (!collections.includes(item.parentCollection) || !isValidRecordId(item.parentId) ||
        !Array.isArray(item.arrayPath) || !Number.isInteger(item.index) || item.index < 0) {
      throw new Error("The stored Trash item is invalid.");
    }
    await restoreNested(item);
  } else {
    if (!collections.includes(item.collection)) throw new Error("The stored collection is no longer supported.");
    const relatedCategories = item.relatedCategories || [];
    const relatedProducts = item.relatedProducts || [];
    const records = [
      { collection: item.collection, record: item.record },
      ...relatedCategories.map((record) => ({ collection: "categories", record })),
      ...relatedProducts.map((record) => ({ collection: "products", record })),
    ];
    for (const { collection, record } of records) {
      if (await getById(collection, record.id)) {
        throw new Error("An item with this ID already exists. Resolve the conflict before restoring.");
      }
    }
    for (const { collection, record } of records) await restoreRecord(collection, record);
    if (item.collection === "products") revalidateProductPages(item.record.slug);
    else if (item.collection === "categories") {
      revalidateProductPages(...relatedProducts.map((product) => product.slug));
      revalidatePath("/");
    } else revalidateContent(item.collection, item.record);
  }
  await removeTrashItems([id]);
  await logAdminAction(actor, "trash.restore", { id, type: item.type, name: item.name });
  return item;
}

export async function removeTrashItems(ids) {
  const { removed, remaining } = await serializeFile(TRASH_FILE, async () => {
    const items = await readArray(TRASH_FILE);
    const selected = items.filter((item) => ids.includes(item.id));
    const kept = items.filter((item) => !ids.includes(item.id));
    if (selected.length) await writeArray(TRASH_FILE, kept);
    return { removed: selected, remaining: kept };
  });
  await removeUnusedProductUploads(removed, remaining);
  return removed;
}

export async function permanentlyDeleteTrashItem(id, confirmation, actor) {
  if (!isValidRecordId(id)) throw new TypeError("A valid Trash item ID is required.");
  const items = await getTrashItems();
  const item = items.find((entry) => entry.id === id);
  if (!item) throw new Error("Trash item not found.");
  if (!item.parentCollection && !collections.includes(item.collection)) {
    throw new Error("The stored collection is no longer supported.");
  }
  if (confirmation !== item.name) throw new Error("Type the item name exactly to delete it permanently.");
  await removeTrashItems([id]);
  await logAdminAction(actor, "trash.permanent-delete", { id, type: item.type, name: item.name });
  return item;
}

export async function emptyTrash(confirmation, actor) {
  if (confirmation !== "EMPTY TRASH") throw new Error('Type "EMPTY TRASH" to empty Trash.');
  const items = await getTrashItems();
  const removed = await removeTrashItems(items.map((item) => item.id));
  await logAdminAction(actor, "trash.empty", { count: removed.length });
  return removed.length;
}

export async function getActivityLog() {
  return (await readArray(AUDIT_FILE)).reverse();
}

export { sectionTypeAtPath };
