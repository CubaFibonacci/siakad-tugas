import type { ZodError } from "zod";

import { isSameOriginRequest } from "@/lib/auth/origin";

import { jsonError } from "./response";

/**
 * Pertahanan CSRF ringan untuk endpoint mutasi.
 * Mengembalikan response 403 jika request berasal dari origin lain.
 */
export function rejectCrossOrigin(request: Request) {
  return isSameOriginRequest(request)
    ? null
    : jsonError("Permintaan ditolak.", 403);
}

export async function readJsonBody(
  request: Request,
): Promise<{ ok: true; value: unknown } | { ok: false }> {
  try {
    return { ok: true, value: await request.json() };
  } catch {
    return { ok: false };
  }
}

export function validationError(error: ZodError) {
  const message = error.issues[0]?.message ?? "Data tidak valid.";
  return jsonError(message, 400);
}
