import "dotenv/config";

import { SignJWT, decodeJwt } from "jose";

import {
  SESSION_AUDIENCE,
  SESSION_ISSUER,
  getAuthSecret,
} from "../src/lib/auth/config";
import {
  signSessionToken,
  verifySessionToken,
} from "../src/lib/auth/jwt";
import { verifyParentAccess } from "../src/lib/security/verify-parent-access";
import { prisma } from "../src/lib/prisma";

/**
 * Verifikasi Tahap 2.
 * Fokus: keutuhan token sesi dan isolasi akses Orang Tua (anti-IDOR).
 *
 * Jalankan:
 *   node --conditions=react-server --import tsx scripts/verify-stage2.ts
 *
 * Flag `--conditions=react-server` membuat paket `server-only` dapat
 * diimpor di luar bundler Next.js.
 */

const failures: string[] = [];

function check(label: string, condition: boolean, detail?: string) {
  const icon = condition ? "✅" : "❌";
  console.log(`${icon} ${label}${detail ? ` — ${detail}` : ""}`);
  if (!condition) failures.push(label);
}

async function makeToken(
  overrides: {
    secret?: Uint8Array;
    issuer?: string;
    audience?: string;
    expiresAt?: number;
    role?: string;
  } = {},
) {
  const now = Math.floor(Date.now() / 1000);

  return new SignJWT({ role: overrides.role ?? "ADMIN" })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject("user-uji")
    .setIssuedAt(now - 60)
    .setIssuer(overrides.issuer ?? SESSION_ISSUER)
    .setAudience(overrides.audience ?? SESSION_AUDIENCE)
    .setExpirationTime(overrides.expiresAt ?? now + 3600)
    .sign(overrides.secret ?? getAuthSecret());
}

async function main() {
  console.log("🔎 Memverifikasi autentikasi & isolasi akses Tahap 2…\n");

  // ── Data seed yang menjadi acuan ────────────────────────────────────────
  const ortuUser = await prisma.user.findUnique({
    where: { email: "ortu@siakad.test" },
    select: { id: true, role: true, parent: { select: { id: true } } },
  });
  const adminUser = await prisma.user.findUnique({
    where: { email: "admin@siakad.test" },
    select: { id: true, role: true },
  });
  const dosenUser = await prisma.user.findUnique({
    where: { email: "dosen@siakad.test" },
    select: { id: true, role: true },
  });
  const mahasiswa1User = await prisma.user.findUnique({
    where: { email: "mahasiswa1@siakad.test" },
    select: { id: true, role: true },
  });
  const student1 = await prisma.student.findFirst({
    where: { nim: "2024010001" },
    select: { id: true, nik: true, userId: true },
  });
  const student2 = await prisma.student.findFirst({
    where: { nim: "2024010002" },
    select: { id: true, nik: true, userId: true },
  });

  check("Data seed lengkap (ortu, admin, dosen, 2 mahasiswa)", Boolean(
    ortuUser && adminUser && dosenUser && mahasiswa1User && student1 && student2,
  ));

  if (
    !ortuUser ||
    !adminUser ||
    !dosenUser ||
    !mahasiswa1User ||
    !student1 ||
    !student2
  ) {
    throw new Error("Seed belum dijalankan. Jalankan `npx prisma db seed`.");
  }

  // ── 1. JWT round-trip ───────────────────────────────────────────────────
  console.log("\n— JWT —");
  const token = await signSessionToken({
    userId: ortuUser.id,
    role: "ORTU",
    sessionId: "test-session-id",
  });
  const session = await verifySessionToken(token);

  check(
    "Token valid dapat diverifikasi dan mempertahankan userId",
    session?.userId === ortuUser.id,
  );
  check(
    "Token valid mempertahankan role",
    session?.role === "ORTU",
    `role=${session?.role}`,
  );
  check(
    "Token valid mempertahankan sessionId",
    session?.sessionId === "test-session-id",
  );

  const payload = decodeJwt(token);
  check(
    "Payload hanya memuat identitas minimum (sub, role, sid, iss, aud, iat, exp)",
    Object.keys(payload).every((key) =>
      ["sub", "role", "sid", "iss", "aud", "iat", "exp"].includes(key),
    ),
    Object.keys(payload).join(", "),
  );
  check(
    "Token tidak membocorkan email",
    !token.toLowerCase().includes("ortu@siakad.test"),
  );
  check(
    "Token tidak membocorkan NIK",
    !token.includes(student1.nik) && !token.includes(student2.nik),
  );

  // ── 2. Token dirusak / dipalsukan ───────────────────────────────────────
  const [header, body, signature] = token.split(".");
  const tamperedSignature = `${header}.${body}.${signature.slice(0, -4)}AAAA`;
  check(
    "Signature yang diubah ditolak",
    (await verifySessionToken(tamperedSignature)) === null,
  );

  const escalatedPayload = Buffer.from(
    JSON.stringify({ ...payload, role: "ADMIN" }),
  ).toString("base64url");
  check(
    "Escalation role tanpa signature sah ditolak",
    (await verifySessionToken(`${header}.${escalatedPayload}.${signature}`)) ===
      null,
  );

  const unsigned = `${Buffer.from(
    JSON.stringify({ alg: "none", typ: "JWT" }),
  ).toString("base64url")}.${Buffer.from(
    JSON.stringify({ ...payload, role: "ADMIN" }),
  ).toString("base64url")}.`;
  check(
    "Token alg=none ditolak",
    (await verifySessionToken(unsigned)) === null,
  );

  check(
    "Token dengan secret berbeda ditolak",
    (await verifySessionToken(
      await makeToken({
        secret: new TextEncoder().encode("secret-palsu-yang-cukup-panjang-32b"),
      }),
    )) === null,
  );

  // ── 3. Klaim token tidak valid ──────────────────────────────────────────
  const now = Math.floor(Date.now() / 1000);
  check(
    "Token kedaluwarsa ditolak",
    (await verifySessionToken(
      await makeToken({ expiresAt: now - 3600 }),
    )) === null,
  );
  check(
    "Issuer salah ditolak",
    (await verifySessionToken(
      await makeToken({ issuer: "bukan-siakad" }),
    )) === null,
  );
  check(
    "Audience salah ditolak",
    (await verifySessionToken(
      await makeToken({ audience: "aplikasi-lain" }),
    )) === null,
  );
  check(
    "Role di luar daftar ditolak",
    (await verifySessionToken(
      await makeToken({ role: "SUPERADMIN" }),
    )) === null,
  );

  // ── 4. Konfigurasi secret ───────────────────────────────────────────────
  const originalSecret = process.env.AUTH_SECRET;
  process.env.AUTH_SECRET = "pendek";
  let shortSecretRejected = false;
  try {
    getAuthSecret();
  } catch {
    shortSecretRejected = true;
  }
  process.env.AUTH_SECRET = originalSecret;
  check("AUTH_SECRET pendek ditolak", shortSecretRejected);

  // ── 5. verifyParentAccess — kasus positif ───────────────────────────────
  console.log("\n— Isolasi Orang Tua (anti-IDOR) —");
  check(
    "Ortu demo boleh mengakses anak tertaut (mahasiswa #1)",
    (await verifyParentAccess(ortuUser.id, student1.id)) === true,
  );
  check(
    "ID dengan spasi dinormalisasi sebelum pengecekan",
    (await verifyParentAccess(`  ${ortuUser.id}  `, ` ${student1.id} `)) ===
      true,
  );

  // ── 6. verifyParentAccess — kasus negatif ───────────────────────────────
  check(
    "Ortu demo DITOLAK mengakses mahasiswa #2",
    (await verifyParentAccess(ortuUser.id, student2.id)) === false,
  );
  check(
    "Akun mahasiswa #1 tidak dianggap orang tua",
    (await verifyParentAccess(mahasiswa1User.id, student1.id)) === false,
  );
  check(
    "Akun admin tidak otomatis lolos helper ortu",
    (await verifyParentAccess(adminUser.id, student1.id)) === false,
  );
  check(
    "Akun dosen tidak otomatis lolos helper ortu",
    (await verifyParentAccess(dosenUser.id, student1.id)) === false,
  );
  check(
    "String kosong ditolak",
    (await verifyParentAccess("", student1.id)) === false,
  );
  check(
    "Whitespace saja ditolak",
    (await verifyParentAccess("   ", "   ")) === false,
  );
  check(
    "Parent user tidak dikenal ditolak",
    (await verifyParentAccess("user-tidak-ada", student1.id)) === false,
  );
  check(
    "Student id tidak dikenal ditolak",
    (await verifyParentAccess(ortuUser.id, "student-tidak-ada")) === false,
  );

  // ── 7. Cakupan data nyata untuk ortu ────────────────────────────────────
  const parent = await prisma.parent.findUnique({
    where: { userId: ortuUser.id },
    select: {
      children: { select: { studentId: true } },
    },
  });
  const linkedIds = parent?.children.map((link) => link.studentId) ?? [];

  check(
    "Relasi ParentStudent hanya berisi mahasiswa #1",
    linkedIds.length === 1 && linkedIds[0] === student1.id,
  );
  check(
    "Mahasiswa #2 tidak muncul di relasi ortu mana pun",
    !linkedIds.includes(student2.id),
  );
  check(
    "Student.userId mahasiswa #1 adalah akun mahasiswa, bukan akun ortu",
    student1.userId === mahasiswa1User.id && student1.userId !== ortuUser.id,
  );

  console.log("\n────────────────────────────────────────────");
  if (failures.length === 0) {
    console.log(
      "✅ Tahap 2 terverifikasi: JWT kokoh dan akses Orang Tua terisolasi.",
    );
  } else {
    console.error(`❌ ${failures.length} verifikasi gagal:`);
    for (const failure of failures) console.error(`   - ${failure}`);
    process.exitCode = 1;
  }
}

main()
  .catch((error) => {
    console.error("Verifikasi gagal:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
