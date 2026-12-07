import "server-only";

import { prisma } from "@/lib/prisma";

export const LOGIN_WINDOW_MS = 15 * 60 * 1000;
export const LOGIN_WINDOW_SECONDS = LOGIN_WINDOW_MS / 1000;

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

  await prisma.loginAttempt
    .deleteMany({
      where: { createdAt: { lt: new Date(now.getTime() - ATTEMPT_RETENTION_MS) } },
    })
    .catch((error: unknown) => {
      console.error("Gagal membersihkan percobaan login lama:", error);
    });
}

export async function clearEmailLoginFailures(email: string): Promise<void> {
  await prisma.loginAttempt.deleteMany({ where: { email } });
}
