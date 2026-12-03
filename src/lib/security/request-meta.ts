import "server-only";

import { createHash } from "node:crypto";

/**
 * Aplikasi diasumsikan berjalan di belakang reverse proxy tepercaya
 * (Vercel, Nginx, atau load balancer) yang menimpa header forwarded.
 * Jangan biarkan client menetapkan header ini secara langsung di production.
 */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  return "unknown";
}

export function hashClientIp(request: Request): string {
  const ip = getClientIp(request);
  const pepper = process.env.AUTH_SECRET ?? "siakad-ip-hash";

  return createHash("sha256")
    .update(`${pepper}:${ip}`)
    .digest("hex")
    .slice(0, 32);
}

export function getUserAgent(request: Request): string | null {
  const userAgent = request.headers.get("user-agent")?.trim();
  return userAgent ? userAgent.slice(0, 300) : null;
}
