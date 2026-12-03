import { NextResponse } from "next/server";

import { recordAuditEvent } from "@/lib/audit/log";
import {
  SESSION_COOKIE,
  sessionCookieOptions,
} from "@/lib/auth/config";
import { isSameOriginRequest } from "@/lib/auth/origin";
import { getSession, getSessionUser } from "@/lib/auth/session";
import { revokeUserSession } from "@/lib/auth/session-store";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Permintaan ditolak." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const [session, user] = await Promise.all([getSession(), getSessionUser()]);

  if (session) {
    await revokeUserSession(session.sessionId);
  }

  if (user && session) {
    await recordAuditEvent({
      action: "AUTH_LOGOUT",
      actor: { id: user.id, email: user.email, role: user.role },
      entityType: "auth",
      entityId: user.id,
      request,
    });
  }

  const response = NextResponse.redirect(
    new URL("/login", request.url),
    303,
  );

  response.cookies.set({
    name: SESSION_COOKIE,
    value: "",
    ...sessionCookieOptions(),
    maxAge: 0,
  });

  response.headers.set("Cache-Control", "no-store");
  return response;
}
