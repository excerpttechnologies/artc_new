import { randomBytes } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import bcrypt from "bcryptjs";

const [username, password] = process.argv.slice(2);

if (!username || !password) {
  console.error(
    'Usage: npm run set-admin-password -- "<admin username>" "<admin password>"',
  );
  process.exit(1);
}
if (password.length < 10) {
  console.error("Choose an admin password with at least 10 characters.");
  process.exit(1);
}

const envPath = path.join(process.cwd(), ".env.local");
let lines = [];
try {
  lines = (await readFile(envPath, "utf8")).split(/\r?\n/);
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

const values = {
  ADMIN_USERNAME: username,
  ADMIN_PASSWORD_HASH: await bcrypt.hash(password, 12),
  ADMIN_SESSION_SECRET: randomBytes(32).toString("base64url"),
};

for (const [key, value] of Object.entries(values)) {
  const lineIndex = lines.findIndex((line) => line.startsWith(`${key}=`));
  const escapedValue = value.replace(/\$/g, "\\$");
  const line = `${key}=${escapedValue}`;
  if (lineIndex === -1) lines.push(line);
  else lines[lineIndex] = line;
}

await writeFile(envPath, `${lines.filter(Boolean).join("\n")}\n`, {
  encoding: "utf8",
  mode: 0o600,
});
console.log(`Updated ${envPath}. Keep this file private and out of version control.`);
