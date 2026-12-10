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
import { normalizePhone } from "@/lib/phone";
import { prisma } from "@/lib/prisma";
import { hashClientIp } from "@/lib/security/request-meta";

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email()
  .max(254);

const loginSchema = z
  .object({
    email: emailSchema.optional(),
    phone: z.string().trim().min(8).max(24).optional(),
    password: z.string().min(1).max(200),
  })
  .strict()
  .superRefine((value, context) => {
    if (!value.email && !value.phone) {
      context.addIssue({
        code: "custom",
        message: "Email atau nomor HP wajib diisi.",
        path: ["email"],
      });
      return;
    }

    if (value.phone && !normalizePhone(value.phone)) {
      context.addIssue({
        code: "custom",
        message: "Format nomor HP tidak valid.",
        path: ["phone"],
      });
    }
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
    return jsonError("Email/nomor HP atau password tidak valid.", 400);
  }

  const { email, password } = parsed.data;
  const usingPhone = !email && Boolean(parsed.data.phone);
  const normalizedPhone = parsed.data.phone
    ? normalizePhone(parsed.data.phone)
    : null;

  if (usingPhone && !normalizedPhone) {
    return jsonError("Format nomor HP tidak valid.", 400);
  }

  const rateLimitKey = usingPhone ? `phone:${normalizedPhone}` : email!;
  const ipHash = hashClientIp(request);

  let verifiedUser: { id: string; email: string; role: AppRole } | null = null;

  try {
    const rateLimit = await checkLoginRateLimit(rateLimitKey, ipHash);
    if (!rateLimit.allowed) {
      const minutes = Math.max(1, Math.ceil(rateLimit.retryAfterSeconds / 60));
      return jsonError(
        `Terlalu banyak percobaan login. Coba lagi dalam ${minutes} menit.`,
        429,
        { "Retry-After": String(rateLimit.retryAfterSeconds) },
      );
    }

    let user:
      | {
          id: string;
          email: string;
          role: AppRole;
          passwordHash: string;
          isActive: boolean;
        }
      | null = null;

    if (usingPhone && normalizedPhone) {
      user = await prisma.user.findUnique({
        where: { phone: normalizedPhone },
        select: {
          id: true,
          email: true,
          role: true,
          passwordHash: true,
          isActive: true,
        },
      });

      if (!user) {
        const legacyParents = await prisma.parent.findMany({
          where: { user: { isActive: true, phone: null } },
          select: { userId: true, noHp: true },
        });
        const match = legacyParents.find(
          (candidate) => normalizePhone(candidate.noHp) === normalizedPhone,
        );

        if (match) {
          user = await prisma.user.findUnique({
            where: { id: match.userId },
            select: {
              id: true,
              email: true,
              role: true,
              passwordHash: true,
              isActive: true,
            },
          });
        }
      }
    } else if (email) {
      user = await prisma.user.findUnique({
        where: { email },
        select: {
          id: true,
          email: true,
          role: true,
          passwordHash: true,
          isActive: true,
        },
      });
    }

    const passwordValid = await verifyPassword(
      password,
      user?.passwordHash ?? null,
    );

    if (!user || !passwordValid || !isAppRole(user.role) || !user.isActive) {
      await recordLoginFailure(rateLimitKey, ipHash);
      await recordAuditEvent({
        action: "AUTH_LOGIN_FAILED",
        actor:
          user && isAppRole(user.role)
            ? { id: user.id, email: user.email, role: user.role }
            : null,
        actorEmail: user?.email ?? rateLimitKey,
        entityType: "auth",
        entityId: user?.id ?? null,
        metadata: {
          reason: "INVALID_CREDENTIALS",
          method: usingPhone ? "PHONE" : "EMAIL",
        },
        request,
      });

      return jsonError(
        usingPhone
          ? "Nomor HP atau password salah."
          : "Email atau password salah.",
        401,
      );
    }

    verifiedUser = {
      id: user.id,
      email: user.email,
      role: user.role,
    };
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

    await clearEmailLoginFailures(rateLimitKey).catch((error: unknown) => {
      console.error("Gagal membersihkan kuota login:", error);
    });
    await recordAuditEvent({
      action: "AUTH_LOGIN_SUCCESS",
      actor: {
        id: verifiedUser.id,
        email: verifiedUser.email,
        role: verifiedUser.role,
      },
      entityType: "auth",
      entityId: verifiedUser.id,
      metadata: {
        role: verifiedUser.role,
        method: usingPhone ? "PHONE" : "EMAIL",
      },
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
