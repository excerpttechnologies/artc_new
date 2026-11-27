import { randomBytes } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import bcrypt from "bcryptjs";

const [login, ...extraArgs] = process.argv.slice(2);

if (!login || extraArgs.length) {
  console.error('Usage: npm run set-admin-password -- "<admin username or email>"');
  process.exit(1);
}

function readHidden(prompt) {
  if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== "function") {
    throw new Error("Run this command in an interactive terminal to enter the password securely.");
  }

  return new Promise((resolve, reject) => {
    let value = "";
    const input = process.stdin;

    function finish(error) {
      input.removeListener("data", onData);
      input.setRawMode(false);
      input.pause();
      process.stdout.write("\n");
      if (error) reject(error);
      else resolve(value);
    }

    function onData(chunk) {
      for (const character of chunk.toString("utf8")) {
        if (character === "\u0003") {
          finish(new Error("Password entry cancelled."));
          return;
        }
        if (character === "\r" || character === "\n") {
          finish();
          return;
        }
        if (character === "\u007f" || character === "\b") {
          value = value.slice(0, -1);
        } else {
          value += character;
        }
      }
    }

    process.stdout.write(prompt);
    input.setRawMode(true);
    input.resume();
    input.on("data", onData);
  });
}

try {
  const username = login.trim();
  if (!username) throw new Error("Enter an admin username or email.");

  const password = await readHidden("Admin password (hidden): ");
  const confirmation = await readHidden("Confirm admin password (hidden): ");
  if (password !== confirmation) throw new Error("The passwords did not match.");
  if (password.length < 10) throw new Error("Choose an admin password with at least 10 characters.");

  const envPath = path.join(process.cwd(), ".env.local");
  let lines = [];
  try {
    lines = (await readFile(envPath, "utf8")).split(/\r?\n/);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const values = {
    ADMIN_EMAIL: username,
    ADMIN_USERNAME: username,
    ADMIN_PASSWORD_HASH: passwordHash,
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

  const credentialsPath = path.join(process.cwd(), "data", "admin-credentials.json");
  try {
    const stored = JSON.parse(await readFile(credentialsPath, "utf8"));
    if (stored && typeof stored === "object" && !Array.isArray(stored)) {
      await writeFile(
        credentialsPath,
        `${JSON.stringify({ ...stored, username, passwordHash }, null, 2)}\n`,
        { encoding: "utf8", mode: 0o600 },
      );
    }
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }

  console.log("Admin credentials updated. The password was saved as a bcrypt hash.");
  console.log("Restart the development server before signing in.");
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
