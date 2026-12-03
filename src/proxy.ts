import { NextResponse, type NextRequest } from "next/server";

import { SESSION_COOKIE } from "@/lib/auth/config";
import { verifySessionToken } from "@/lib/auth/jwt";
import { ROLE_HOME } from "@/lib/auth/roles";

/**
 * Proxy = pertahanan lapis pertama untuk rute halaman.
 * Otorisasi data tetap WAJIB diulang di Server Component/Route Handler.
 */
function harden(response: NextResponse): NextResponse {
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  response.headers.set("Vary", "Cookie");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

function redirectTo(path: string, request: NextRequest): NextResponse {
  return harden(NextResponse.redirect(new URL(path, request.url)));
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySessionToken(token) : null;

  if (pathname === "/login") {
    if (session) {
      return redirectTo(ROLE_HOME[session.role], request);
    }

    return NextResponse.next();
  }

  if (!session) {
    const response = redirectTo("/login", request);
    if (token) {
      response.cookies.delete(SESSION_COOKIE);
    }
    return response;
  }

  if (pathname === "/dashboard" || pathname === "/dashboard/") {
    return redirectTo(ROLE_HOME[session.role], request);
  }

  const home = ROLE_HOME[session.role];
  const isAllowedPath = pathname === home || pathname.startsWith(`${home}/`);

  if (!isAllowedPath) {
    return redirectTo("/forbidden", request);
  }

  return harden(NextResponse.next());
}

export const config = {
  matcher: ["/dashboard/:path*", "/login"],
};
