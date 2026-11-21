import { readdir } from "node:fs/promises";
import path from "node:path";

const imageExtensions = new Set([".avif", ".jpg", ".jpeg", ".png", ".webp"]);

function createAltText(fileName) {
  const baseName = path.parse(fileName).name.replace(/[_.-]+/g, " ").trim();
  return baseName.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export async function readMarqueeImages() {
  const directory = path.join(process.cwd(), "public", "images", "marquee");
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }

  return entries
    .filter((entry) => entry.isFile() && imageExtensions.has(path.extname(entry.name).toLowerCase()))
    .sort((left, right) => left.name.localeCompare(right.name, undefined, { numeric: true, sensitivity: "base" }))
    .map((entry) => ({
      src: `/images/marquee/${encodeURIComponent(entry.name)}`,
      alt: createAltText(entry.name),
    }));
}
