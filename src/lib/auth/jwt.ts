import { SignJWT, jwtVerify } from "jose";

import {
  SESSION_AUDIENCE,
  SESSION_ISSUER,
  SESSION_TTL_SECONDS,
  getAuthSecret,
} from "./config";
import { isAppRole, type AppRole } from "./roles";

export type SessionPayload = {
  userId: string;
  role: AppRole;
  sessionId: string;
};

/**
 * Token hanya memuat identitas minimum: user id, role, dan ID sesi.
 * Email, NIK, dan data pribadi lain tidak dimasukkan ke JWT.
 */
export async function signSessionToken(
  payload: SessionPayload,
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);

  return new SignJWT({ role: payload.role, sid: payload.sessionId })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(payload.userId)
    .setIssuedAt(now)
    .setIssuer(SESSION_ISSUER)
    .setAudience(SESSION_AUDIENCE)
    .setExpirationTime(now + SESSION_TTL_SECONDS)
    .sign(getAuthSecret());
}

/**
 * Verifikasi signature, issuer, audience, dan masa berlaku.
 * Semua kegagalan diperlakukan sama: sesi tidak valid.
 */
export async function verifySessionToken(
  token: string,
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getAuthSecret(), {
      algorithms: ["HS256"],
      issuer: SESSION_ISSUER,
      audience: SESSION_AUDIENCE,
      clockTolerance: 5,
    });

    if (
      typeof payload.sub !== "string" ||
      typeof payload.sid !== "string" ||
      payload.sid.length === 0 ||
      !isAppRole(payload.role)
    ) {
      return null;
    }

    return {
      userId: payload.sub,
      role: payload.role,
      sessionId: payload.sid,
    };
  } catch {
    return null;
  }
}
