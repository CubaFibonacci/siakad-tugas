import "server-only";

import { prisma } from "@/lib/prisma";

/** Jendela pengamatan rate limit. */
export const LOGIN_WINDOW_MS = 15 * 60 * 1000;
export const LOGIN_WINDOW_SECONDS = LOGIN_WINDOW_MS / 1000;

/** Maksimal kegagalan per email dan per IP dalam satu jendela. */
const EMAIL_MAX_FAILURES = 5;
const IP_MAX_FAILURES = 100;

const ATTEMPT_RETENTION_MS = 24 * 60 * 60 * 1000;

export type LoginRateLimitResult =
  | { allowed: true }
  | {
      allowed: false;
      retryAfterSeconds: number;
      scope: "email" | "ip" | "email+ip";
    };

type AttemptWhere = {
  email?: string;
  ipHash?: string;
  createdAt: { gte: Date };
};

/**
 * Menghitung sisa waktu sampai jumlah kegagalan turun di bawah batas.
 * Jika count = 6 dan limit = 5, dua baris tertua harus kedaluwarsa.
 */
async function retryAtFor(
  where: AttemptWhere,
  count: number,
  limit: number,
  now: number,
): Promise<number> {
  if (count < limit) {
    return 0;
  }

  const expiredNeeded = count - limit;
  const attempt = await prisma.loginAttempt.findFirst({
    where,
    orderBy: { createdAt: "asc" },
    skip: expiredNeeded,
    select: { createdAt: true },
  });

  return attempt
    ? attempt.createdAt.getTime() + LOGIN_WINDOW_MS
    : now + LOGIN_WINDOW_MS;
}

export async function checkLoginRateLimit(
  email: string,
  ipHash: string,
): Promise<LoginRateLimitResult> {
  const now = Date.now();
  const windowStart = new Date(now - LOGIN_WINDOW_MS);

  const [emailFailures, ipFailures] = await Promise.all([
    prisma.loginAttempt.count({
      where: { email, createdAt: { gte: windowStart } },
    }),
    prisma.loginAttempt.count({
      where: { ipHash, createdAt: { gte: windowStart } },
    }),
  ]);

  const emailBlocked = emailFailures >= EMAIL_MAX_FAILURES;
  const ipBlocked = ipFailures >= IP_MAX_FAILURES;

  if (!emailBlocked && !ipBlocked) {
    return { allowed: true };
  }

  const [emailRetryAt, ipRetryAt] = await Promise.all([
    emailBlocked
      ? retryAtFor(
          { email, createdAt: { gte: windowStart } },
          emailFailures,
          EMAIL_MAX_FAILURES,
          now,
        )
      : 0,
    ipBlocked
      ? retryAtFor(
          { ipHash, createdAt: { gte: windowStart } },
          ipFailures,
          IP_MAX_FAILURES,
          now,
        )
      : 0,
  ]);

  const retryAt = Math.max(emailRetryAt, ipRetryAt);

  return {
    allowed: false,
    retryAfterSeconds: Math.max(
      1,
      Math.ceil((retryAt - now) / 1000),
    ),
    scope:
      emailBlocked && ipBlocked
        ? "email+ip"
        : emailBlocked
          ? "email"
          : "ip",
  };
}

export async function recordLoginFailure(
  email: string,
  ipHash: string,
): Promise<void> {
  const now = new Date();

  await prisma.loginAttempt.create({
    data: { email, ipHash, createdAt: now },
  });

  // Housekeeping oportunistik agar tabel tidak tumbuh tanpa batas.
  await prisma.loginAttempt
    .deleteMany({
      where: { createdAt: { lt: new Date(now.getTime() - ATTEMPT_RETENTION_MS) } },
    })
    .catch((error: unknown) => {
      console.error("Gagal membersihkan percobaan login lama:", error);
    });
}

/**
 * Login berhasil menghapus kuota gagal untuk email tersebut.
 * Kuota per IP sengaja tidak dihapus agar satu akun valid tidak bisa dipakai
 * untuk mereset proteksi credential stuffing dari IP yang sama.
 */
export async function clearEmailLoginFailures(email: string): Promise<void> {
  await prisma.loginAttempt.deleteMany({ where: { email } });
}
