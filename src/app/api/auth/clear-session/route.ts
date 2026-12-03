import { NextResponse } from "next/server";

import { SESSION_COOKIE } from "@/lib/auth/config";

/**
 * Dipakai saat token masih valid secara kriptografis tetapi user/role
 * di database sudah tidak cocok. Menghapus cookie mencegah redirect loop.
 */
export async function GET(request: Request) {
  const response = NextResponse.redirect(new URL("/login", request.url), 303);

  response.cookies.set({
    name: SESSION_COOKIE,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });

  response.headers.set("Cache-Control", "no-store");
  return response;
}
