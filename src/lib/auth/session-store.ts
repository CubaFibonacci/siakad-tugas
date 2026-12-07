import "server-only";

import { randomBytes } from "node:crypto";

import { prisma } from "@/lib/prisma";

import { SESSION_TTL_SECONDS } from "./config";

const DAY_MS = 24 * 60 * 60 * 1000;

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

export async function revokeUserSession(sessionId: string): Promise<void> {
  await prisma.userSession.updateMany({
    where: { id: sessionId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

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
