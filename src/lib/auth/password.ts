import bcrypt from "bcryptjs";

/**
 * Hash dummy dengan cost yang sama seperti akun asli.
 * Dipakai saat email tidak ditemukan agar waktu respons tetap mirip
 * dan keberadaan akun tidak mudah ditebak lewat timing.
 */
const DUMMY_HASH =
  "$2b$12$90/2HsEXISyLDqWonwWthu.Be9yTrndqkVIZCEhZ0dYtk2chnUVuS";

/**
 * Selalu menjalankan tepat satu bcrypt.compare.
 * Mengembalikan false jika hash tidak tersedia atau tidak cocok.
 */
export async function verifyPassword(
  password: string,
  passwordHash: string | null | undefined,
): Promise<boolean> {
  const hash = passwordHash ?? DUMMY_HASH;

  try {
    const matches = await bcrypt.compare(password, hash);
    return Boolean(passwordHash) && matches;
  } catch {
    return false;
  }
}
