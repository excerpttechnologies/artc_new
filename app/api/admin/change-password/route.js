import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { getAdminCredentials, saveAdminPasswordHash } from "../../../../lib/adminCredentials";

export const runtime = "nodejs";

export async function POST(request) {
  let payload;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid password request." }, { status: 400 });
  }
  const currentPassword = typeof payload?.currentPassword === "string" ? payload.currentPassword : "";
  const newPassword = typeof payload?.newPassword === "string" ? payload.newPassword : "";
  if (newPassword.length < 12 || newPassword.length > 128) {
    return NextResponse.json({ error: "New password must be between 12 and 128 characters." }, { status: 400 });
  }
  const credentials = await getAdminCredentials();
  if (!currentPassword || !await bcrypt.compare(currentPassword, credentials.passwordHash)) {
    return NextResponse.json({ error: "Current password is incorrect." }, { status: 401 });
  }
  const passwordHash = await bcrypt.hash(newPassword, 12);
  await saveAdminPasswordHash(passwordHash);
  return NextResponse.json({ success: true, message: "Password updated. Use the new password on your next login." });
}
