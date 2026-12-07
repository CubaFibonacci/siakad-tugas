import "server-only";

import type { NextResponse } from "next/server";

import { jsonError } from "@/lib/api/response";

import { getSessionUser, type SessionUser } from "./session";
import type { AppRole } from "./roles";

export type ApiAuthResult =
  | { ok: true; user: SessionUser }
  | { ok: false; response: NextResponse };

export async function requireApiRole(
  ...roles: AppRole[]
): Promise<ApiAuthResult> {
  const user = await getSessionUser();

  if (!user) {
    return {
      ok: false,
      response: jsonError("Sesi tidak valid atau sudah berakhir.", 401),
    };
  }

  if (roles.length > 0 && !roles.includes(user.role)) {
    return {
      ok: false,
      response: jsonError("Anda tidak memiliki akses ke resource ini.", 403),
    };
  }

  return { ok: true, user };
}
