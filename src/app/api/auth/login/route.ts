import { NextResponse } from "next/server";
import { z } from "zod";

import {
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  sessionCookieOptions,
} from "@/lib/auth/config";
import { signSessionToken } from "@/lib/auth/jwt";
import { isSameOriginRequest } from "@/lib/auth/origin";
import { verifyPassword } from "@/lib/auth/password";
import {
  checkLoginRateLimit,
  clearEmailLoginFailures,
  recordLoginFailure,
} from "@/lib/auth/rate-limit";
import { ROLE_HOME, isAppRole, type AppRole } from "@/lib/auth/roles";
import {
  createUserSession,
  revokeUserSession,
} from "@/lib/auth/session-store";
import { recordAuditEvent } from "@/lib/audit/log";
import { jsonError } from "@/lib/api/response";
import { prisma } from "@/lib/prisma";
import { hashClientIp } from "@/lib/security/request-meta";

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(200),
});

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return jsonError("Permintaan ditolak.", 403);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Format permintaan tidak valid.", 400);
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Email atau password tidak valid.", 400);
  }

  const { email, password } = parsed.data;
  const ipHash = hashClientIp(request);

  let verifiedUser: { id: string; role: AppRole } | null = null;

  try {
    const rateLimit = await checkLoginRateLimit(email, ipHash);
    if (!rateLimit.allowed) {
      const minutes = Math.max(1, Math.ceil(rateLimit.retryAfterSeconds / 60));
      return jsonError(
        `Terlalu banyak percobaan login. Coba lagi dalam ${minutes} menit.`,
        429,
        { "Retry-After": String(rateLimit.retryAfterSeconds) },
      );
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, role: true, passwordHash: true, isActive: true },
    });

    // Selalu jalankan bcrypt.compare, bahkan saat user tidak ditemukan.
    const passwordValid = await verifyPassword(
      password,
      user?.passwordHash ?? null,
    );

    if (!user || !passwordValid || !isAppRole(user.role) || !user.isActive) {
      await recordLoginFailure(email, ipHash);
      await recordAuditEvent({
        action: "AUTH_LOGIN_FAILED",
        actor:
          user && isAppRole(user.role)
            ? { id: user.id, email, role: user.role }
            : null,
        actorEmail: email,
        entityType: "auth",
        entityId: user?.id ?? null,
        metadata: { reason: "INVALID_CREDENTIALS" },
        request,
      });

      // Pesan seragam: jangan bocorkan apakah email terdaftar / akun aktif.
      return jsonError("Email atau password salah.", 401);
    }

    verifiedUser = { id: user.id, role: user.role };
  } catch (error) {
    console.error("Login gagal: kesalahan basis data.", error);
    return jsonError("Layanan autentikasi sedang tidak tersedia.", 500);
  }

  let session: { id: string; expiresAt: Date } | null = null;

  try {
    session = await createUserSession(verifiedUser.id);
    const token = await signSessionToken({
      userId: verifiedUser.id,
      role: verifiedUser.role,
      sessionId: session.id,
    });

    await clearEmailLoginFailures(email).catch((error: unknown) => {
      console.error("Gagal membersihkan kuota login:", error);
    });
    await recordAuditEvent({
      action: "AUTH_LOGIN_SUCCESS",
      actor: { id: verifiedUser.id, email, role: verifiedUser.role },
      entityType: "auth",
      entityId: verifiedUser.id,
      metadata: { role: verifiedUser.role },
      request,
    });

    const response = NextResponse.json(
      { ok: true, redirectTo: ROLE_HOME[verifiedUser.role] },
      { headers: { "Cache-Control": "no-store" } },
    );

    response.cookies.set({
      name: SESSION_COOKIE,
      value: token,
      ...sessionCookieOptions(),
      maxAge: SESSION_TTL_SECONDS,
    });

    return response;
  } catch (error) {
    if (session) {
      await revokeUserSession(session.id).catch(() => undefined);
    }

    console.error("Login gagal: tidak dapat membuat sesi.", error);
    return jsonError("Layanan autentikasi sedang tidak tersedia.", 500);
  }
}
