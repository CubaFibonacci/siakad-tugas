import "dotenv/config";

import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import { z } from "zod";

/**
 * Membuat satu akun ADMIN awal tanpa menyeed data demo.
 *
 * Pemakaian (PowerShell):
 *   $env:BOOTSTRAP_ADMIN_EMAIL="admin@kampus.ac.id"
 *   $env:BOOTSTRAP_ADMIN_PASSWORD="password-kuat-minimal-12"
 *   npm run admin:create
 *
 * Skrip bersifat idempoten:
 * - email belum ada  → akun ADMIN dibuat
 * - email sudah ADMIN → tidak ada perubahan
 * - email sudah role lain → gagal, tidak menimpa akun
 *
 * Jangan menaruh password asli di .env secara permanen. Gunakan environment
 * variable sekali pakai, lalu hapus setelah akun berhasil dibuat.
 */

const BCRYPT_ROUNDS = 12;

const inputSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("BOOTSTRAP_ADMIN_EMAIL tidak valid.")
    .max(254, "Email terlalu panjang."),
  password: z
    .string()
    .min(12, "BOOTSTRAP_ADMIN_PASSWORD minimal 12 karakter.")
    .max(200, "Password terlalu panjang."),
});

function fail(message: string): never {
  console.error(`❌ ${message}`);
  process.exit(1);
}

const parsed = inputSchema.safeParse({
  email: process.env.BOOTSTRAP_ADMIN_EMAIL ?? "",
  password: process.env.BOOTSTRAP_ADMIN_PASSWORD ?? "",
});

if (!parsed.success) {
  const issue = parsed.error.issues[0];
  fail(issue?.message ?? "Input admin awal tidak valid.");
}

const { email, password } = parsed.data;

if (password.toLowerCase() === email.toLowerCase()) {
  fail("Password tidak boleh sama dengan email.");
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  fail("DATABASE_URL belum diatur.");
}

let databaseHost = "tidak diketahui";
try {
  databaseHost = new URL(databaseUrl).hostname;
} catch {
  fail("DATABASE_URL bukan URL yang valid.");
}

const prisma = new PrismaClient();

async function main() {
  console.log(`🔎 Target database: ${databaseHost}`);

  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true, role: true, isActive: true },
  });

  if (existing) {
    if (existing.role !== Role.ADMIN) {
      fail(
        `Email ${email} sudah terdaftar sebagai ${existing.role}. ` +
          "Gunakan email lain; role akun yang ada tidak diubah.",
      );
    }

    console.log(
      `✅ Admin ${email} sudah ada (aktif=${existing.isActive}). Tidak ada perubahan.`,
    );
    return;
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      role: Role.ADMIN,
      isActive: true,
    },
    select: { id: true },
  });

  // Jejak bootstrap bersifat best-effort; kegagalan audit tidak membatalkan
  // pembuatan admin.
  await prisma.auditLog
    .create({
      data: {
        actorEmail: "system:bootstrap",
        action: "USER_CREATE",
        entityType: "user",
        entityId: user.id,
        metadata: { role: "ADMIN", source: "bootstrap" },
      },
    })
    .catch((error: unknown) => {
      console.error("⚠️  Admin dibuat, tetapi audit log gagal ditulis:", error);
    });

  console.log(`✅ Admin awal dibuat: ${email}`);
  console.log(
    "⚠️  Hapus BOOTSTRAP_ADMIN_EMAIL/BOOTSTRAP_ADMIN_PASSWORD dari environment setelah ini.",
  );
}

main()
  .catch((error: unknown) => {
    console.error("❌ Gagal membuat admin awal:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
