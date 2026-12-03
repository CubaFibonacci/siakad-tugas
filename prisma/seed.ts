import { BehaviorCategory, PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

/**
 * SEED DEMO SIAKAD — HANYA UNTUK LINGKUNGAN LOKAL.
 *
 * Data sengaja dibuat untuk menguji isolasi akses Orang Tua:
 * - `ortu@siakad.test` HANYA tertaut ke mahasiswa #1 (Andi Pratama).
 * - Mahasiswa #2 (Siti Nurhaliza) TIDAK memiliki orang tua terdaftar,
 *   sehingga harus menghasilkan 403 bila diakses oleh ortu tersebut.
 *
 * Jangan pernah memakai kredensial demo ini di production.
 */

const prisma = new PrismaClient();
const BCRYPT_ROUNDS = 12;

const accounts = {
  admin: {
    email: "admin@siakad.test",
    password: "Admin#2026",
    role: Role.ADMIN,
  },
  dosen: {
    email: "dosen@siakad.test",
    password: "Dosen#2026",
    role: Role.DOSEN,
  },
  mahasiswa1: {
    email: "mahasiswa1@siakad.test",
    password: "Mhs1#2026",
    role: Role.MAHASISWA,
  },
  mahasiswa2: {
    email: "mahasiswa2@siakad.test",
    password: "Mhs2#2026",
    role: Role.MAHASISWA,
  },
  ortu: {
    email: "ortu@siakad.test",
    password: "Ortu#2026",
    role: Role.ORTU,
  },
} as const;

/** Konversi nilai angka (0–100) menjadi nilai huruf standar. */
function toGradeLetter(score: number): string {
  if (score >= 85) return "A";
  if (score >= 80) return "A-";
  if (score >= 75) return "B+";
  if (score >= 70) return "B";
  if (score >= 65) return "B-";
  if (score >= 60) return "C+";
  if (score >= 55) return "C";
  if (score >= 50) return "C-";
  if (score >= 40) return "D";
  return "E";
}

async function upsertUser(
  email: string,
  passwordHash: string,
  role: Role,
) {
  return prisma.user.upsert({
    where: { email },
    update: { passwordHash, role, isActive: true },
    create: { email, passwordHash, role, isActive: true },
  });
}

async function upsertGrade(
  studentId: string,
  lecturerId: string,
  mataKuliah: string,
  nilaiAngka: number,
  semester: number,
) {
  const nilaiHuruf = toGradeLetter(nilaiAngka);

  return prisma.grade.upsert({
    where: {
      studentId_mataKuliah_semester: { studentId, mataKuliah, semester },
    },
    update: { lecturerId, nilaiAngka, nilaiHuruf },
    create: {
      studentId,
      lecturerId,
      mataKuliah,
      nilaiAngka,
      nilaiHuruf,
      semester,
    },
  });
}

async function upsertBehaviorLog(data: {
  id: string;
  studentId: string;
  lecturerId: string;
  tanggal: string;
  kategori: BehaviorCategory;
  deskripsi: string;
}) {
  return prisma.behaviorLog.upsert({
    where: { id: data.id },
    update: {
      studentId: data.studentId,
      lecturerId: data.lecturerId,
      tanggal: new Date(data.tanggal),
      kategori: data.kategori,
      deskripsi: data.deskripsi,
    },
    create: {
      ...data,
      tanggal: new Date(data.tanggal),
    },
  });
}

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Seed demo ditolak: jangan pernah menjalankan data demo di production.",
    );
  }

  console.log("🌱 Memulai seed demo SIAKAD…");

  // Hash dibuat sekali per password unik agar seed lebih cepat.
  const [adminHash, dosenHash, mhs1Hash, mhs2Hash, ortuHash] =
    await Promise.all([
      bcrypt.hash(accounts.admin.password, BCRYPT_ROUNDS),
      bcrypt.hash(accounts.dosen.password, BCRYPT_ROUNDS),
      bcrypt.hash(accounts.mahasiswa1.password, BCRYPT_ROUNDS),
      bcrypt.hash(accounts.mahasiswa2.password, BCRYPT_ROUNDS),
      bcrypt.hash(accounts.ortu.password, BCRYPT_ROUNDS),
    ]);

  // ── Akun login ──────────────────────────────────────────────────────────
  await upsertUser(accounts.admin.email, adminHash, accounts.admin.role);
  const dosenUser = await upsertUser(
    accounts.dosen.email,
    dosenHash,
    accounts.dosen.role,
  );
  const mhs1User = await upsertUser(
    accounts.mahasiswa1.email,
    mhs1Hash,
    accounts.mahasiswa1.role,
  );
  const mhs2User = await upsertUser(
    accounts.mahasiswa2.email,
    mhs2Hash,
    accounts.mahasiswa2.role,
  );
  const ortuUser = await upsertUser(
    accounts.ortu.email,
    ortuHash,
    accounts.ortu.role,
  );

  // ── Profil dosen ────────────────────────────────────────────────────────
  const lecturer = await prisma.lecturer.upsert({
    where: { userId: dosenUser.id },
    update: {
      nidn: "0512038701",
      nama: "Dr. Rina Kusuma, M.Kom.",
    },
    create: {
      userId: dosenUser.id,
      nidn: "0512038701",
      nama: "Dr. Rina Kusuma, M.Kom.",
    },
  });

  // ── Profil mahasiswa ────────────────────────────────────────────────────
  const student1 = await prisma.student.upsert({
    where: { userId: mhs1User.id },
    update: {
      nim: "2024010001",
      nik: "3201012501050001",
      nama: "Andi Pratama",
      prodi: "Teknik Informatika",
      semester: 3,
    },
    create: {
      userId: mhs1User.id,
      nim: "2024010001",
      nik: "3201012501050001",
      nama: "Andi Pratama",
      prodi: "Teknik Informatika",
      semester: 3,
    },
  });

  const student2 = await prisma.student.upsert({
    where: { userId: mhs2User.id },
    update: {
      nim: "2024010002",
      nik: "3201014805060002",
      nama: "Siti Nurhaliza",
      prodi: "Sistem Informasi",
      semester: 3,
    },
    create: {
      userId: mhs2User.id,
      nim: "2024010002",
      nik: "3201014805060002",
      nama: "Siti Nurhaliza",
      prodi: "Sistem Informasi",
      semester: 3,
    },
  });

  // ── Profil orang tua ────────────────────────────────────────────────────
  const parent = await prisma.parent.upsert({
    where: { userId: ortuUser.id },
    update: {
      nama: "Bambang Pratama",
      noHp: "081234567890",
    },
    create: {
      userId: ortuUser.id,
      nama: "Bambang Pratama",
      noHp: "081234567890",
    },
  });

  // ── Tautan orang tua ↔ anak (HANYA anak #1) ─────────────────────────────
  // Hapus tautan lain milik akun demo ini agar hasil seed deterministik.
  await prisma.parentStudent.deleteMany({
    where: {
      parentId: parent.id,
      studentId: { not: student1.id },
    },
  });

  await prisma.parentStudent.upsert({
    where: {
      parentId_studentId: {
        parentId: parent.id,
        studentId: student1.id,
      },
    },
    update: {},
    create: { parentId: parent.id, studentId: student1.id },
  });

  // ── Nilai ───────────────────────────────────────────────────────────────
  await Promise.all([
    upsertGrade(student1.id, lecturer.id, "Pemrograman Web", 90, 3),
    upsertGrade(student1.id, lecturer.id, "Basis Data", 86, 3),
    upsertGrade(
      student1.id,
      lecturer.id,
      "Algoritma dan Struktur Data",
      80,
      2,
    ),
    upsertGrade(student2.id, lecturer.id, "Pemrograman Web", 78, 3),
    upsertGrade(student2.id, lecturer.id, "Basis Data", 74, 3),
    upsertGrade(student2.id, lecturer.id, "Jaringan Komputer", 82, 3),
  ]);

  // ── Catatan perilaku ────────────────────────────────────────────────────
  await Promise.all([
    upsertBehaviorLog({
      id: "seed-behavior-001",
      studentId: student1.id,
      lecturerId: lecturer.id,
      tanggal: "2026-09-15T10:00:00+07:00",
      kategori: BehaviorCategory.POSITIF,
      deskripsi: "Juara 2 hackathon tingkat universitas.",
    }),
    upsertBehaviorLog({
      id: "seed-behavior-002",
      studentId: student1.id,
      lecturerId: lecturer.id,
      tanggal: "2026-10-02T13:30:00+07:00",
      kategori: BehaviorCategory.POSITIF,
      deskripsi: "Aktif membantu mahasiswa lain sebagai asisten lab.",
    }),
    upsertBehaviorLog({
      id: "seed-behavior-003",
      studentId: student1.id,
      lecturerId: lecturer.id,
      tanggal: "2026-11-10T09:00:00+07:00",
      kategori: BehaviorCategory.CATATAN,
      deskripsi: "Disarankan mengikuti program mentoring akademik.",
    }),
    upsertBehaviorLog({
      id: "seed-behavior-004",
      studentId: student1.id,
      lecturerId: lecturer.id,
      tanggal: "2026-11-20T16:00:00+07:00",
      kategori: BehaviorCategory.PELANGGARAN,
      deskripsi: "Terlambat mengumpulkan tugas besar selama dua hari.",
    }),
    // Catatan milik mahasiswa #2 — dipakai untuk membuktikan isolasi data.
    upsertBehaviorLog({
      id: "seed-behavior-005",
      studentId: student2.id,
      lecturerId: lecturer.id,
      tanggal: "2026-09-20T11:00:00+07:00",
      kategori: BehaviorCategory.POSITIF,
      deskripsi: "Aktif dalam kegiatan himpunan mahasiswa.",
    }),
    upsertBehaviorLog({
      id: "seed-behavior-006",
      studentId: student2.id,
      lecturerId: lecturer.id,
      tanggal: "2026-11-05T08:00:00+07:00",
      kategori: BehaviorCategory.PELANGGARAN,
      deskripsi: "Tidak menghadiri tiga pertemuan tanpa keterangan.",
    }),
  ]);

  const [userCount, studentCount, parentCount, linkCount, gradeCount, logCount] =
    await Promise.all([
      prisma.user.count(),
      prisma.student.count(),
      prisma.parent.count(),
      prisma.parentStudent.count(),
      prisma.grade.count(),
      prisma.behaviorLog.count(),
    ]);

  console.log("\n✅ Seed selesai.\n");
  console.log(
    `Ringkasan: ${userCount} user, ${studentCount} mahasiswa, ${parentCount} orang tua, ` +
      `${linkCount} tautan anak, ${gradeCount} nilai, ${logCount} catatan perilaku.`,
  );

  console.table([
    {
      Peran: "ADMIN",
      Email: accounts.admin.email,
      Password: accounts.admin.password,
    },
    {
      Peran: "DOSEN",
      Email: accounts.dosen.email,
      Password: accounts.dosen.password,
    },
    {
      Peran: "MAHASISWA #1 (anak terdaftar)",
      Email: accounts.mahasiswa1.email,
      Password: accounts.mahasiswa1.password,
    },
    {
      Peran: "MAHASISWA #2 (bukan anak ortu demo)",
      Email: accounts.mahasiswa2.email,
      Password: accounts.mahasiswa2.password,
    },
    {
      Peran: "ORTU (hanya terhubung ke mahasiswa #1)",
      Email: accounts.ortu.email,
      Password: accounts.ortu.password,
    },
  ]);

  console.log(
    "\n⚠️  Kredensial di atas hanya untuk demo lokal. Jangan dipakai di production.",
  );
}

main()
  .catch((error) => {
    console.error("❌ Seed gagal:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
