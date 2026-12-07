import bcrypt from "bcryptjs";

const DUMMY_HASH =
  "$2b$12$90/2HsEXISyLDqWonwWthu.Be9yTrndqkVIZCEhZ0dYtk2chnUVuS";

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
