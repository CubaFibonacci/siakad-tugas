import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

/**
 * Verifikasi cepat Tahap 1.
 * Fokus: integritas relasi dan kesiapan skenario uji isolasi data Orang Tua.
 *
 * Jalankan: npx tsx scripts/verify-stage1.ts
 */

const prisma = new PrismaClient();
const failures: string[] = [];

function check(label: string, condition: boolean, detail?: string) {
  const icon = condition ? "✅" : "❌";
  console.log(`${icon} ${label}${detail ? ` — ${detail}` : ""}`);
  if (!condition) failures.push(label);
}

async function main() {
  console.log("🔎 Memverifikasi data seed Tahap 1…\n");

  const users = await prisma.user.findMany();
  const students = await prisma.student.findMany();
  const parents = await prisma.parent.findMany();
  const links = await prisma.parentStudent.findMany();
  const grades = await prisma.grade.findMany();
  const logs = await prisma.behaviorLog.findMany();
  const courses = await prisma.course.findMany();
  const classes = await prisma.classSection.findMany();
  const assignments = await prisma.assignment.findMany();

  check("Jumlah user = 5", users.length === 5, `ditemukan ${users.length}`);
  check("Jumlah mahasiswa = 2", students.length === 2);
  check("Jumlah orang tua = 1", parents.length === 1);
  check(
    "Hanya ada 1 tautan ParentStudent",
    links.length === 1,
    `ditemukan ${links.length}`,
  );
  check("Jumlah nilai = 32", grades.length === 32, `ditemukan ${grades.length}`);
  check("Jumlah catatan perilaku = 6", logs.length === 6);
  check("Jumlah mata kuliah = 16", courses.length === 16);
  check("Jumlah kelas = 16", classes.length === 16);
  check("Jumlah tugas = 16", assignments.length === 16);
  check(
    "Kedua mahasiswa berada di Semester 5",
    students.every((student) => student.semester === 5),
  );

  const roleCounts = users.reduce<Record<string, number>>((acc, user) => {
    acc[user.role] = (acc[user.role] ?? 0) + 1;
    return acc;
  }, {});

  check("Terdapat 1 ADMIN", roleCounts[Role.ADMIN] === 1);
  check("Terdapat 1 DOSEN", roleCounts[Role.DOSEN] === 1);
  check("Terdapat 2 MAHASISWA", roleCounts[Role.MAHASISWA] === 2);
  check("Terdapat 1 ORTU", roleCounts[Role.ORTU] === 1);

  const ortu = await prisma.user.findUnique({
    where: { email: "ortu@siakad.test" },
    include: {
      parent: {
        include: {
          children: { include: { student: true } },
        },
      },
    },
  });

  const student1 = students.find((student) => student.nim === "2024010001");
  const student2 = students.find((student) => student.nim === "2024010002");

  check("Akun ortu demo memiliki profil Parent", Boolean(ortu?.parent));
  check(
    "Orang tua demo hanya memiliki 1 anak",
    ortu?.parent?.children.length === 1,
    `ditemukan ${ortu?.parent?.children.length ?? 0}`,
  );
  check(
    "Anak yang tertaut adalah mahasiswa #1 (NIM 2024010001)",
    ortu?.parent?.children[0]?.student.nim === "2024010001",
  );
  check(
    "Mahasiswa #2 TIDAK tertaut ke orang tua mana pun",
    student2 ? (await prisma.parentStudent.count({ where: { studentId: student2.id } })) === 0 : false,
  );

  if (student1 && ortu?.parent) {
    const ownLogs = await prisma.behaviorLog.findMany({
      where: {
        studentId: { in: ortu.parent.children.map((link) => link.studentId) },
      },
      select: { studentId: true },
    });

    check(
      "Semua catatan yang dapat dijangkau ortu milik mahasiswa #1",
      ownLogs.every((log) => log.studentId === student1.id),
    );
  }

  // Pastikan kredensial demo benar-benar dapat diverifikasi dan tidak plaintext.
  const credentials = [
    ["admin@siakad.test", "Admin#2026"],
    ["dosen@siakad.test", "Dosen#2026"],
    ["mahasiswa1@siakad.test", "Mhs1#2026"],
    ["mahasiswa2@siakad.test", "Mhs2#2026"],
    ["ortu@siakad.test", "Ortu#2026"],
  ] as const;

  for (const [email, password] of credentials) {
    const user = users.find((candidate) => candidate.email === email);
    const valid = user ? await bcrypt.compare(password, user.passwordHash) : false;
    check(`Password demo valid & ter-hash: ${email}`, valid);
    check(
      `Bukan plaintext: ${email}`,
      Boolean(user && user.passwordHash !== password && user.passwordHash.startsWith("$2")),
    );
  }

  console.log("\n────────────────────────────────────────────");
  if (failures.length === 0) {
    console.log("✅ Tahap 1 terverifikasi. Data siap untuk setup autentikasi.");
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
