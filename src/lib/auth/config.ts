export const SESSION_COOKIE = "siakad_session";

/** Sesi berlaku 8 jam. */
export const SESSION_TTL_SECONDS = 60 * 60 * 8;

export const SESSION_ISSUER = "siakad";
export const SESSION_AUDIENCE = "siakad-web";

/**
 * Secret minimal 32 karakter. Jangan pernah memakai nilai default di production.
 * Nilai dibaca dari environment, bukan dari kode.
 */
export function getAuthSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error(
      "AUTH_SECRET wajib diisi dan minimal 32 karakter. Lihat .env.example.",
    );
  }

  return new TextEncoder().encode(secret);
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}
