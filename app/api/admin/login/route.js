import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, ADMIN_SESSION_MAX_AGE, createAdminSession } from "../../../../lib/auth";
import { getAdminCredentials, normalizeAdminLogin } from "../../../../lib/adminCredentials";

export const runtime = "nodejs";

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;
const failedAttempts = new Map();
const loginError = "Login failed. Please check your credentials.";

function getClientKey(request) {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");
  return (forwardedFor?.split(",")[0] || realIp || "unknown").trim();
}

function isLocked(key, now) {
  const current = failedAttempts.get(key);
  if (!current) return false;
  if (current.lockedUntil > now) return true;
  if (current.lockedUntil) {
    failedAttempts.delete(key);
    return false;
  }
  return false;
}

function registerFailure(key, now) {
  const current = failedAttempts.get(key);
  const attempts = (current?.count || 0) + 1;
  failedAttempts.set(key, {
    count: attempts >= MAX_FAILED_ATTEMPTS ? 0 : attempts,
    lockedUntil: attempts >= MAX_FAILED_ATTEMPTS ? now + LOCK_DURATION_MS : 0,
  });
}

export async function POST(request) {
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 4096) {
    return NextResponse.json({ error: loginError }, { status: 400 });
  }

  let payload;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: loginError }, { status: 400 });
  }

  const username = typeof payload?.username === "string" ? payload.username.trim() : "";
  const password = typeof payload?.password === "string" ? payload.password : "";
  if (!username || !password || password.length > 1024) {
    return NextResponse.json({ error: loginError }, { status: 401 });
  }

  const clientKey = getClientKey(request);
  const now = Date.now();
  if (isLocked(clientKey, now)) {
    return NextResponse.json({ error: loginError }, { status: 429 });
  }

  let credentials;
  try {
    credentials = await getAdminCredentials();
  } catch (error) {
    console.error("Unable to read administrator credentials.", error);
    return NextResponse.json({ error: "Admin login is temporarily unavailable." }, { status: 503 });
  }
  const configuredUsername = credentials.username;
  const configuredHash = credentials.passwordHash;
  if (!configuredUsername || !configuredHash || !process.env.ADMIN_SESSION_SECRET) {
    console.error("Admin login is not configured. Set ADMIN_EMAIL (or ADMIN_USERNAME), ADMIN_PASSWORD_HASH, and ADMIN_SESSION_SECRET.");
    return NextResponse.json(
      { error: "Admin login is temporarily unavailable." },
      { status: 503 },
    );
  }

  let passwordMatches;
  try {
    passwordMatches = await bcrypt.compare(password, configuredHash);
  } catch (error) {
    console.error("The configured admin password hash is invalid.", error);
    return NextResponse.json(
      { error: "Admin login is temporarily unavailable." },
      { status: 503 },
    );
  }

  if (
    normalizeAdminLogin(username) !== normalizeAdminLogin(configuredUsername) ||
    !passwordMatches
  ) {
    registerFailure(clientKey, now);
    return NextResponse.json({ error: loginError }, { status: 401 });
  }

  failedAttempts.delete(clientKey);
  try {
    const token = await createAdminSession(configuredUsername);
    const response = NextResponse.json({ success: true });
    response.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: ADMIN_SESSION_MAX_AGE,
    });
    return response;
  } catch (error) {
    console.error("Unable to create the admin session.", error);
    return NextResponse.json(
      { error: "Admin login is temporarily unavailable." },
      { status: 503 },
    );
  }
}
