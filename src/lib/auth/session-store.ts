import "server-only";

import { randomBytes } from "node:crypto";

import { prisma } from "@/lib/prisma";

import { SESSION_TTL_SECONDS } from "./config";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Membuat sesi server-side dengan ID acak 256-bit.
 * ID ini yang dimasukkan sebagai klaim `sid` di JWT, bukan token utuh.
 */
export async function createUserSession(userId: string) {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_SECONDS * 1000);

  const session = await prisma.userSession.create({
    data: {
      id: randomBytes(32).toString("base64url"),
      userId,
      expiresAt,
      createdAt: now,
    },
    select: { id: true, expiresAt: true },
  });

  await pruneSessions(now);

  return session;
}

/**
 * Pencabutan bersifat idempoten: logout berulang atau sesi yang sudah
 * kedaluwarsa tetap menghasilkan respons sukses.
 */
export async function revokeUserSession(sessionId: string): Promise<void> {
  await prisma.userSession.updateMany({
    where: { id: sessionId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

/**
 * Mencabut seluruh sesi milik user. `exceptSessionId` dipakai saat Admin
 * mengganti password/email akunnya sendiri agar sesi yang sedang aktif tetap
 * hidup.
 */
export async function revokeAllUserSessions(
  userId: string,
  exceptSessionId?: string,
): Promise<number> {
  const result = await prisma.userSession.updateMany({
    where: {
      userId,
      revokedAt: null,
      ...(exceptSessionId ? { id: { not: exceptSessionId } } : {}),
    },
    data: { revokedAt: new Date() },
  });

  return result.count;
}

/**
 * Housekeeping oportunistik: hapus sesi kedaluwarsa dan sesi yang sudah
 * dicabut lebih dari 7 hari lalu. Kegagalan cleanup tidak boleh menggagalkan
 * login.
 */
async function pruneSessions(now: Date): Promise<void> {
  try {
    await prisma.userSession.deleteMany({
      where: {
        OR: [
          { expiresAt: { lte: now } },
          { revokedAt: { not: null, lt: new Date(now.getTime() - 7 * DAY_MS) } },
        ],
      },
    });
  } catch (error) {
    console.error("Gagal membersihkan sesi lama:", error);
  }
}
