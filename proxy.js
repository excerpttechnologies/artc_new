import { NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSession } from "./lib/auth";

export async function proxy(request) {
  const { pathname } = request.nextUrl;
  if (pathname === "/contact") {
    const url = request.nextUrl.clone();
    url.pathname = "/Contact";
    return NextResponse.redirect(url);
  }

  if (pathname === "/admin/login" || pathname === "/api/admin/login") {
    return NextResponse.next();
  }

  const isProtectedPage =
    pathname === "/admin" || pathname.startsWith("/admin/");
  const isProtectedApi = pathname.startsWith("/api/admin/");
  if (isProtectedPage || isProtectedApi) {
    const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
    if (await verifyAdminSession(token)) return NextResponse.next();
    if (isProtectedApi) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/admin/login";
    loginUrl.search = "";
    loginUrl.searchParams.set(
      "next",
      `${pathname}${request.nextUrl.search}`,
    );
    const response = NextResponse.redirect(loginUrl);
    response.cookies.set(ADMIN_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/contact", "/admin", "/admin/:path*", "/api/admin/:path*"],
};
