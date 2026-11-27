import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

const DATA_DIRECTORY = path.join(process.cwd(), "data");
const COLLECTION_FILES = Object.freeze({
  products: "products.json",
  categories: "categories.json",
  enquiries: "enquiries.json",
  applications: "applications.json",
  careers: "careers.json",
  pages: "pages.json",
  settings: "settings.json",
  gallery: "gallery.json",
});
const writeQueues = new Map();

function getFilePath(collection) {
  const fileName = COLLECTION_FILES[collection];
  if (!fileName) throw new Error(`Unknown data collection: ${collection}`);
  return path.join(DATA_DIRECTORY, fileName);
}

async function readCollection(collection) {
  const filePath = getFilePath(collection);
  try {
    const contents = await readFile(filePath, "utf8");
    const records = JSON.parse(contents);
    if (!Array.isArray(records)) {
      throw new Error(`Data collection "${collection}" must contain a JSON array.`);
    }
    return records;
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

async function writeCollection(collection, records) {
  const filePath = getFilePath(collection);
  await mkdir(DATA_DIRECTORY, { recursive: true });
  const temporaryPath = `${filePath}.${process.pid}.${randomUUID()}.tmp`;
  await writeFile(temporaryPath, `${JSON.stringify(records, null, 2)}\n`, "utf8");
  await rename(temporaryPath, filePath);
}

function serializeCollection(collection, operation) {
  const previous = writeQueues.get(collection) || Promise.resolve();
  const current = previous.catch(() => {}).then(operation);
  writeQueues.set(collection, current.catch(() => {}));
  return current;
}

function cloneRecord(record) {
  if (!record || typeof record !== "object" || Array.isArray(record)) {
    throw new TypeError("A data record must be an object.");
  }
  const serialized = JSON.stringify(record);
  if (serialized === undefined) throw new TypeError("The data record is not serializable.");
  return JSON.parse(serialized);
}

export async function getAll(collection) {
  return readCollection(collection);
}

export async function getById(collection, id) {
  if (typeof id !== "string" || !id) return null;
  const records = await readCollection(collection);
  return records.find((record) => record.id === id) || null;
}

export async function create(collection, input) {
  const record = cloneRecord(input);
  return serializeCollection(collection, async () => {
    const records = await readCollection(collection);
    const created = { ...record, id: randomUUID() };
    records.push(created);
    await writeCollection(collection, records);
    return created;
  });
}

function getChatEnquiryActivityTime(record) {
  const lastMessage = Array.isArray(record.conversation)
    ? record.conversation[record.conversation.length - 1]
    : null;
  const value = record.updatedAt || lastMessage?.time || record.createdAt;
  const timestamp = Date.parse(value || "");
  return Number.isFinite(timestamp) ? timestamp : 0;
}

export async function appendChatEnquiryMessage({
  sessionId,
  role,
  text,
  time,
  pageUrl,
  name = "",
  phone = "",
  email = "",
  product = "",
}) {
  return serializeCollection("enquiries", async () => {
    const records = await readCollection("enquiries");
    const messageTime = Date.parse(time);
    const recentRecord = records
      .filter((record) => record.source === "Chat assistant" && record.sessionId === sessionId)
      .sort((left, right) => getChatEnquiryActivityTime(right) - getChatEnquiryActivityTime(left))
      .find((record) => {
        const activityTime = getChatEnquiryActivityTime(record);
        return activityTime > 0 &&
          messageTime >= activityTime &&
          messageTime - activityTime <= 30 * 60 * 1000;
      });
    if (!recentRecord && role === "assistant") return null;
    const message = { role, text, time };

    if (recentRecord) {
      recentRecord.conversation = Array.isArray(recentRecord.conversation)
        ? [...recentRecord.conversation, message]
        : [message];
      recentRecord.requirement = role === "visitor" ? text : recentRecord.requirement || "";
      recentRecord.name = name || recentRecord.name || "";
      recentRecord.phone = phone || recentRecord.phone || "";
      recentRecord.email = email || recentRecord.email || "";
      recentRecord.product = product || recentRecord.product || "";
      recentRecord.pageUrl = pageUrl;
      recentRecord.updatedAt = time;
      if (role === "visitor") recentRecord.status = "New";
      await writeCollection("enquiries", records);
      return recentRecord;
    }

    const created = {
      id: randomUUID(),
      name,
      phone,
      email,
      product,
      requirement: role === "visitor" ? text : "",
      source: "Chat assistant",
      status: "New",
      createdAt: time,
      updatedAt: time,
      pageUrl,
      sessionId,
      conversation: [message],
    };
    records.push(created);
    await writeCollection("enquiries", records);
    return created;
  });
}

export async function update(collection, id, updates) {
  if (typeof id !== "string" || !id) throw new TypeError("A record ID is required.");
  const patch = cloneRecord(updates);
  delete patch.id;
  return serializeCollection(collection, async () => {
    const records = await readCollection(collection);
    const index = records.findIndex((record) => record.id === id);
    if (index === -1) return null;
    records[index] = { ...records[index], ...patch, id };
    await writeCollection(collection, records);
    return records[index];
  });
}

export async function remove(collection, id) {
  if (typeof id !== "string" || !id) throw new TypeError("A record ID is required.");
  return serializeCollection(collection, async () => {
    const records = await readCollection(collection);
    const index = records.findIndex((record) => record.id === id);
    if (index === -1) return null;
    const [removed] = records.splice(index, 1);
    await writeCollection(collection, records);
    return removed;
  });
}

export async function restoreRecord(collection, input) {
  const record = cloneRecord(input);
  if (typeof record.id !== "string" || !record.id) {
    throw new TypeError("A restored record must have an ID.");
  }
  return serializeCollection(collection, async () => {
    const records = await readCollection(collection);
    if (records.some((entry) => entry.id === record.id)) {
      throw new Error("A record with this ID already exists.");
    }
    records.push(record);
    await writeCollection(collection, records);
    return record;
  });
}

export async function seedCollection(collection, records) {
  if (!Array.isArray(records)) throw new TypeError("Seed data must be an array.");
  return serializeCollection(collection, async () => {
    const existing = await readCollection(collection);
    if (existing.length > 0) return { seeded: false, count: existing.length };
    const seededRecords = records.map((record) => {
      const cleanRecord = cloneRecord(record);
      return { ...cleanRecord, id: cleanRecord.id || randomUUID() };
    });
    await writeCollection(collection, seededRecords);
    return { seeded: true, count: seededRecords.length };
  });
}

export async function replaceCollection(collection, records) {
  if (!Array.isArray(records)) throw new TypeError("Seed data must be an array.");
  return serializeCollection(collection, async () => {
    const seededRecords = records.map((record) => {
      const cleanRecord = cloneRecord(record);
      return { ...cleanRecord, id: cleanRecord.id || randomUUID() };
    });
    await writeCollection(collection, seededRecords);
    return { count: seededRecords.length };
  });
}

export const collections = Object.freeze(Object.keys(COLLECTION_FILES));
