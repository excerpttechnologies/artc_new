import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const credentialsPath = path.join(process.cwd(), "data", "admin-credentials.json");

export function normalizeAdminLogin(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

function getConfiguredUsername() {
  return process.env.ADMIN_EMAIL?.trim() || process.env.ADMIN_USERNAME?.trim() || "";
}

export async function getAdminCredentials() {
  const configuredUsername = getConfiguredUsername();
  try {
    const stored = JSON.parse(await readFile(credentialsPath, "utf8"));
    if (typeof stored.passwordHash === "string" && stored.passwordHash) {
      return {
        username: configuredUsername || stored.username?.trim() || "",
        passwordHash: stored.passwordHash,
      };
    }
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  return {
    username: configuredUsername,
    passwordHash: process.env.ADMIN_PASSWORD_HASH || "",
  };
}

export async function saveAdminPasswordHash(passwordHash) {
  if (typeof passwordHash !== "string" || !passwordHash.startsWith("$2")) {
    throw new TypeError("A bcrypt password hash is required.");
  }
  await mkdir(path.dirname(credentialsPath), { recursive: true });
  await writeFile(
    credentialsPath,
    `${JSON.stringify({ username: getConfiguredUsername(), passwordHash }, null, 2)}\n`,
    { encoding: "utf8", mode: 0o600 },
  );
}
