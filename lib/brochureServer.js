import { existsSync } from "node:fs";
import path from "node:path";
import { getBrochureAction } from "./brochure";

function publicPdfExists(file) {
  const publicDirectory = path.resolve(process.cwd(), "public");
  const relativePath = file.slice(1);
  const resolvedPath = path.resolve(publicDirectory, relativePath);
  if (!resolvedPath.startsWith(`${publicDirectory}${path.sep}`)) return false;
  return existsSync(resolvedPath);
}

export function getPublicBrochureAction(brochure) {
  const action = getBrochureAction(brochure);
  if (action?.kind === "file" && !publicPdfExists(action.href)) return null;
  return action;
}
