import {
  AcademicEventType,
  AttendanceStatus,
  BehaviorCategory,
  InvoiceStatus,
  LecturerEmploymentStatus,
  LecturerIdentifierType,
  PaymentMethod,
  PrismaClient,
  Role,
  StudentFundingType,
} from "@prisma/client";
import bcrypt from "bcryptjs";

import { normalizePhone, toLocalPhone } from "../src/lib/phone";

const prisma = new PrismaClient();
const BCRYPT_ROUNDS = 12;

/**
 * Akun demo. `phone` ditulis dalam format lokal (`08…`) agar mudah dibaca,
 * lalu dinormalkan ke format kanonik `628…` sebelum disimpan di `User.phone`
 * supaya bisa langsung dipakai login (Dosen, Mahasiswa, Orang Tua).
 */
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
    phone: "081200000101",
  },
  mahasiswa1: {
    email: "mahasiswa1@siakad.test",
    password: "Mhs1#2026",
    role: Role.MAHASISWA,
    phone: "081200000102",
  },
  mahasiswa2: {
    email: "mahasiswa2@siakad.test",
    password: "Mhs2#2026",
    role: Role.MAHASISWA,
    phone: "081200000103",
  },
  ortu: {
    email: "ortu@siakad.test",
    password: "Ortu#2026",
    role: Role.ORTU,
    phone: "081234567890",
  },
} as const;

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

const courseCatalog = [
  {
    kode: "TIF101",
    nama: "Pemrograman Dasar",
    sks: 3,
    semester: 1,
    kelas: "TI-1A",
    hari: 1,
    mulai: "08:00",
    selesai: "10:30",
    ruang: "Lab Komputer 1",
    nilai1: 88,
    nilai2: 78,
    tugas: "Latihan Algoritma Dasar",
    tugasOffset: -250,
  },
  {
    kode: "TIF102",
    nama: "Matematika Diskrit",
    sks: 3,
    semester: 1,
    kelas: "TI-1A",
    hari: 3,
    mulai: "10:40",
    selesai: "13:10",
    ruang: "Ruang 2.01",
    nilai1: 84,
    nilai2: 75,
    tugas: "Studi Kasus Relasi & Fungsi",
    tugasOffset: -240,
  },
  {
    kode: "TIF103",
    nama: "Pengantar Teknologi Informasi",
    sks: 2,
    semester: 1,
    kelas: "TI-1A",
    hari: 4,
    mulai: "13:20",
    selesai: "15:00",
    ruang: "Ruang 1.04",
    nilai1: 80,
    nilai2: 72,
    tugas: "Ringkasan Perkembangan TI",
    tugasOffset: -230,
  },
  {
    kode: "TIF201",
    nama: "Algoritma dan Struktur Data",
    sks: 3,
    semester: 2,
    kelas: "TI-2A",
    hari: 2,
    mulai: "08:00",
    selesai: "10:30",
    ruang: "Lab Komputer 2",
    nilai1: 86,
    nilai2: 80,
    tugas: "Implementasi Linked List",
    tugasOffset: -190,
  },
  {
    kode: "TIF202",
    nama: "Basis Data I",
    sks: 3,
    semester: 2,
    kelas: "TI-2A",
    hari: 3,
    mulai: "13:20",
    selesai: "15:50",
    ruang: "Lab Basis Data",
    nilai1: 82,
    nilai2: 76,
    tugas: "Perancangan ERD Perpustakaan",
    tugasOffset: -180,
  },
  {
    kode: "TIF203",
    nama: "Pemrograman Web I",
    sks: 3,
    semester: 2,
    kelas: "TI-2A",
    hari: 5,
    mulai: "08:00",
    selesai: "10:30",
    ruang: "Lab Komputer 1",
    nilai1: 90,
    nilai2: 78,
    tugas: "Website Profil Sederhana",
    tugasOffset: -170,
  },
  {
    kode: "TIF301",
    nama: "Pemrograman Web",
    sks: 3,
    semester: 3,
    kelas: "TI-3A",
    hari: 1,
    mulai: "13:20",
    selesai: "15:50",
    ruang: "Lab Komputer 1",
    nilai1: 90,
    nilai2: 78,
    tugas: "Aplikasi CRUD Sederhana",
    tugasOffset: -110,
  },
  {
    kode: "TIF302",
    nama: "Basis Data",
    sks: 3,
    semester: 3,
    kelas: "TI-3A",
    hari: 2,
    mulai: "10:40",
    selesai: "13:10",
    ruang: "Lab Basis Data",
    nilai1: 86,
    nilai2: 74,
    tugas: "Optimasi Query Akademik",
    tugasOffset: -100,
  },
  {
    kode: "TIF303",
    nama: "Jaringan Komputer",
    sks: 3,
    semester: 3,
    kelas: "TI-3A",
    hari: 4,
    mulai: "08:00",
    selesai: "10:30",
    ruang: "Lab Jaringan",
    nilai1: 80,
    nilai2: 82,
    tugas: "Konfigurasi VLAN",
    tugasOffset: -90,
  },
  {
    kode: "TIF304",
    nama: "Sistem Operasi",
    sks: 2,
    semester: 3,
    kelas: "TI-3A",
    hari: 5,
    mulai: "10:40",
    selesai: "12:20",
    ruang: "Ruang 3.02",
    nilai1: 78,
    nilai2: 70,
    tugas: "Analisis Penjadwalan CPU",
    tugasOffset: -80,
  },
  {
    kode: "TIF401",
    nama: "Rekayasa Perangkat Lunak",
    sks: 3,
    semester: 4,
    kelas: "TI-4A",
    hari: 1,
    mulai: "10:40",
    selesai: "13:10",
    ruang: "Ruang 4.01",
    nilai1: 88,
    nilai2: 76,
    tugas: "Dokumen Kebutuhan Sistem",
    tugasOffset: -55,
  },
  {
    kode: "TIF402",
    nama: "Keamanan Informasi",
    sks: 3,
    semester: 4,
    kelas: "TI-4A",
    hari: 3,
    mulai: "08:00",
    selesai: "10:30",
    ruang: "Lab Keamanan",
    nilai1: 84,
    nilai2: 72,
    tugas: "Analisis Risiko Keamanan",
    tugasOffset: -45,
  },
  {
    kode: "TIF403",
    nama: "Analitik Data",
    sks: 3,
    semester: 4,
    kelas: "TI-4A",
    hari: 5,
    mulai: "13:20",
    selesai: "15:50",
    ruang: "Lab Data",
    nilai1: 82,
    nilai2: 70,
    tugas: "Visualisasi Data Akademik",
    tugasOffset: -35,
  },
  {
    kode: "TIF501",
    nama: "Proyek Akhir / Capstone",
    sks: 4,
    semester: 5,
    kelas: "TI-5A",
    hari: 2,
    mulai: "13:20",
    selesai: "16:50",
    ruang: "Ruang Project",
    nilai1: 90,
    nilai2: 80,
    tugas: "Proposal Proyek Akhir",
    tugasOffset: 2,
    belumDikumpulkan: true,
  },
  {
    kode: "TIF502",
    nama: "Pemrograman Mobile",
    sks: 3,
    semester: 5,
    kelas: "TI-5A",
    hari: 3,
    mulai: "16:00",
    selesai: "18:30",
    ruang: "Lab Mobile",
    nilai1: 86,
    nilai2: 76,
    tugas: "Prototype Aplikasi Mobile",
    tugasOffset: 4,
    belumDikumpulkan: true,
  },
  {
    kode: "TIF503",
    nama: "Cloud Computing",
    sks: 3,
    semester: 5,
    kelas: "TI-5A",
    hari: 5,
    mulai: "16:00",
    selesai: "18:30",
    ruang: "Lab Cloud",
    nilai1: 88,
    nilai2: 74,
    tugas: "Deploy Aplikasi ke Cloud",
    tugasOffset: 6,
    belumDikumpulkan: true,
  },
] as const;

function daysFromNow(days: number): Date {
  const date = new Date();
  date.setHours(10, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return date;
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

/**
 * Tetapkan nomor HP login untuk akun demo.
 *
 * Nomor HP demo bisa saja sudah dipakai akun lain pada database yang sudah
 * berisi data, dan nomor yang sudah tersimpan tidak boleh ditimpa karena
 * mungkin sudah diperbarui Admin. Karena itu nomor dipasang hanya bila akun
 * belum memilikinya, lalu dicari nomor bebas berikutnya bila nomor preferensi
 * sudah terpakai — pola yang sama dengan `seedLecturerIdentifier`.
 */
async function claimDemoPhone(
  userId: string,
  preferred: string,
): Promise<string | null> {
  const existing = await prisma.user.findUnique({
    where: { id: userId },
    select: { phone: true },
  });

  if (existing?.phone) {
    return existing.phone;
  }

  const normalized = normalizePhone(preferred);

  if (!normalized) {
    return null;
  }

  const base = normalized.slice(0, -2);
  const candidates = [normalized];

  for (let index = 0; index <= 99; index += 1) {
    const candidate = `${base}${String(index).padStart(2, "0")}`;

    if (candidate !== normalized) {
      candidates.push(candidate);
    }
  }

  for (const candidate of candidates) {
    const taken = await prisma.user.findFirst({
      where: { phone: candidate },
      select: { id: true },
    });

    if (!taken) {
      await prisma.user.update({
        where: { id: userId },
        data: { phone: candidate },
      });
      return candidate;
    }
  }

  return null;
}

/**
 * NIDN demo bisa saja sudah dipakai dosen lain pada database yang sudah berisi
 * data. Gunakan NIDN yang tersimpan untuk akun seed bila ada, atau cari nomor
 * bebas terdekat agar seeder tetap idempoten.
 */
async function seedLecturerIdentifier(
  userId: string,
  preferred: string,
): Promise<string | null> {
  const existing = await prisma.lecturer.findUnique({
    where: { userId },
    select: { identifierNumber: true },
  });

  if (existing?.identifierNumber) {
    return existing.identifierNumber;
  }

  const base = preferred.replace(/\d{2}$/, "");

  for (let index = 1; index <= 99; index += 1) {
    const candidate = `${base}${String(index).padStart(2, "0")}`;
    const taken = await prisma.lecturer.findUnique({
      where: { identifierNumber: candidate },
      select: { id: true },
    });

    if (!taken) {
      return candidate;
    }
  }

  return null;
}

/** Tampilkan nomor HP demo dalam format lokal (`08…`) agar mudah dibaca. */
function demoPhoneLabel(phone: string | null): string {
  if (!phone) {
    return "—";
  }

  return toLocalPhone(phone) ?? phone;
}

async function upsertGrade(
  studentId: string,
  lecturerId: string,
  mataKuliah: string,
  nilaiAngka: number,
  semester: number,
  optional: {
    classId?: string;
    courseId?: string;
    sks?: number;
  } = {},
) {
  const nilaiHuruf = toGradeLetter(nilaiAngka);
  const data = {
    lecturerId,
    mataKuliah,
    nilaiAngka,
    nilaiHuruf,
    semester,
    classId: optional.classId ?? null,
    courseId: optional.courseId ?? null,
    sks: optional.sks ?? 3,
  };

  return prisma.grade.upsert({
    where: {
      studentId_mataKuliah_semester: { studentId, mataKuliah, semester },
    },
    update: data,
    create: {
      studentId,
      ...data,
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

  const [adminHash, dosenHash, mhs1Hash, mhs2Hash, ortuHash] =
    await Promise.all([
      bcrypt.hash(accounts.admin.password, BCRYPT_ROUNDS),
      bcrypt.hash(accounts.dosen.password, BCRYPT_ROUNDS),
      bcrypt.hash(accounts.mahasiswa1.password, BCRYPT_ROUNDS),
      bcrypt.hash(accounts.mahasiswa2.password, BCRYPT_ROUNDS),
      bcrypt.hash(accounts.ortu.password, BCRYPT_ROUNDS),
    ]);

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

  // Nomor HP login untuk fitur "Masuk dengan Nomor HP" (Dosen, Mahasiswa,
  // Orang Tua).
  const dosenPhone = await claimDemoPhone(dosenUser.id, accounts.dosen.phone);
  const mhs1Phone = await claimDemoPhone(
    mhs1User.id,
    accounts.mahasiswa1.phone,
  );
  const mhs2Phone = await claimDemoPhone(
    mhs2User.id,
    accounts.mahasiswa2.phone,
  );
  const ortuPhone = await claimDemoPhone(ortuUser.id, accounts.ortu.phone);

  const lecturerIdentifierNumber = await seedLecturerIdentifier(
    dosenUser.id,
    "0512038701",
  );

  const lecturer = await prisma.lecturer.upsert({
    where: { userId: dosenUser.id },
    update: {
      identifierType: LecturerIdentifierType.NIDN,
      identifierNumber: lecturerIdentifierNumber,
      employmentStatus: LecturerEmploymentStatus.TETAP,
      nama: "Dr. Rina Kusuma, M.Kom.",
    },
    create: {
      userId: dosenUser.id,
      identifierType: LecturerIdentifierType.NIDN,
      identifierNumber: lecturerIdentifierNumber,
      employmentStatus: LecturerEmploymentStatus.TETAP,
      nama: "Dr. Rina Kusuma, M.Kom.",
    },
  });

  const student1 = await prisma.student.upsert({
    where: { userId: mhs1User.id },
    update: {
      nim: "2024010001",
      nik: "3201012501050001",
      nama: "Andi Pratama",
      prodi: "Teknik Informatika",
      semester: 5,
      fundingType: StudentFundingType.BEASISWA,
    },
    create: {
      userId: mhs1User.id,
      nim: "2024010001",
      nik: "3201012501050001",
      nama: "Andi Pratama",
      prodi: "Teknik Informatika",
      semester: 5,
      fundingType: StudentFundingType.BEASISWA,
    },
  });

  const student2 = await prisma.student.upsert({
    where: { userId: mhs2User.id },
    update: {
      nim: "2024010002",
      nik: "3201014805060002",
      nama: "Siti Nurhaliza",
      prodi: "Sistem Informasi",
      semester: 5,
      fundingType: StudentFundingType.MANDIRI,
    },
    create: {
      userId: mhs2User.id,
      nim: "2024010002",
      nik: "3201014805060002",
      nama: "Siti Nurhaliza",
      prodi: "Sistem Informasi",
      semester: 5,
      fundingType: StudentFundingType.MANDIRI,
    },
  });

  const parent = await prisma.parent.upsert({
    where: { userId: ortuUser.id },
    update: {
      nama: "Bambang Pratama",
      noHp: ortuPhone ?? "081234567890",
    },
    create: {
      userId: ortuUser.id,
      nama: "Bambang Pratama",
      noHp: ortuPhone ?? "081234567890",
    },
  });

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

  for (const item of courseCatalog) {
    const course = await prisma.course.upsert({
      where: { kode: item.kode },
      update: {
        nama: item.nama,
        sks: item.sks,
        semester: item.semester,
        prodi: "Teknik Informatika",
      },
      create: {
        id: `seed-course-${item.kode.toLowerCase()}`,
        kode: item.kode,
        nama: item.nama,
        sks: item.sks,
        semester: item.semester,
        prodi: "Teknik Informatika",
      },
    });

    const classSection = await prisma.classSection.upsert({
      where: {
        courseId_nama: { courseId: course.id, nama: item.kelas },
      },
      update: {
        lecturerId: lecturer.id,
        ruang: item.ruang,
      },
      create: {
        id: `seed-class-${item.kode.toLowerCase()}`,
        courseId: course.id,
        lecturerId: lecturer.id,
        nama: item.kelas,
        ruang: item.ruang,
      },
    });

    await Promise.all(
      [student1, student2].map((student) =>
        prisma.enrollment.upsert({
          where: {
            classId_studentId: {
              classId: classSection.id,
              studentId: student.id,
            },
          },
          update: {},
          create: { classId: classSection.id, studentId: student.id },
        }),
      ),
    );

    await prisma.classSchedule.upsert({
      where: { id: `seed-schedule-${item.kode.toLowerCase()}` },
      update: {
        classId: classSection.id,
        hari: item.hari,
        mulai: item.mulai,
        selesai: item.selesai,
        ruang: item.ruang,
      },
      create: {
        id: `seed-schedule-${item.kode.toLowerCase()}`,
        classId: classSection.id,
        hari: item.hari,
        mulai: item.mulai,
        selesai: item.selesai,
        ruang: item.ruang,
      },
    });

    await Promise.all([
      upsertGrade(student1.id, lecturer.id, item.nama, item.nilai1, item.semester, {
        classId: classSection.id,
        courseId: course.id,
        sks: item.sks,
      }),
      upsertGrade(student2.id, lecturer.id, item.nama, item.nilai2, item.semester, {
        classId: classSection.id,
        courseId: course.id,
        sks: item.sks,
      }),
    ]);

    // Bersihkan absensi legacy (tanpa pertemuan) agar data demo konsisten
    // dengan skema 13 pertemuan terstruktur.
    await prisma.attendance.deleteMany({
      where: { classId: classSection.id, pertemuan: null },
    });

    const attendancePlans = [
      {
        studentId: student1.id,
        statusFor: (meeting: number): AttendanceStatus => {
          if (item.kode === "TIF503" && meeting === 5) {
            return AttendanceStatus.ALFA;
          }
          if (meeting === 9) {
            return AttendanceStatus.IZIN;
          }
          return AttendanceStatus.HADIR;
        },
        noteFor: (meeting: number): string | undefined => {
          if (item.kode === "TIF503" && meeting === 5) {
            return "Tidak hadir tanpa keterangan pada pertemuan cloud.";
          }
          if (meeting === 9) {
            return "Izin mengikuti kegiatan himpunan.";
          }
          return undefined;
        },
      },
      {
        studentId: student2.id,
        statusFor: (meeting: number): AttendanceStatus => {
          if (item.kode === "TIF303" && meeting === 3) {
            return AttendanceStatus.ALFA;
          }
          if (meeting === 10) {
            return AttendanceStatus.SAKIT;
          }
          return AttendanceStatus.HADIR;
        },
        noteFor: (meeting: number): string | undefined =>
          meeting === 10 ? "Surat dokter terlampir." : undefined,
      },
    ];

    for (const plan of attendancePlans) {
      for (let meeting = 1; meeting <= 13; meeting += 1) {
        const tanggal = daysFromNow(-91 + meeting * 7);

        await prisma.attendance.upsert({
          where: {
            classId_studentId_pertemuan: {
              classId: classSection.id,
              studentId: plan.studentId,
              pertemuan: meeting,
            },
          },
          update: {
            tanggal,
            status: plan.statusFor(meeting),
            catatan: plan.noteFor(meeting),
          },
          create: {
            classId: classSection.id,
            studentId: plan.studentId,
            pertemuan: meeting,
            tanggal,
            status: plan.statusFor(meeting),
            catatan: plan.noteFor(meeting),
          },
        });
      }
    }

    const deadline = daysFromNow(item.tugasOffset);
    const assignment = await prisma.assignment.upsert({
      where: { id: `seed-assignment-${item.kode.toLowerCase()}` },
      update: {
        classId: classSection.id,
        judul: item.tugas,
        deskripsi: `Tugas ${item.nama} untuk kelas ${item.kelas}.`,
        deadline,
      },
      create: {
        id: `seed-assignment-${item.kode.toLowerCase()}`,
        classId: classSection.id,
        judul: item.tugas,
        deskripsi: `Tugas ${item.nama} untuk kelas ${item.kelas}.`,
        deadline,
      },
    });

    const belumDikumpulkan = "belumDikumpulkan" in item;
    const submittedAt = new Date(deadline.getTime() - 24 * 60 * 60 * 1000);

    await Promise.all([
      prisma.submission.upsert({
        where: {
          assignmentId_studentId: {
            assignmentId: assignment.id,
            studentId: student1.id,
          },
        },
        update: {
          submittedAt: belumDikumpulkan ? null : submittedAt,
          nilai: belumDikumpulkan ? null : item.nilai1,
          catatan: belumDikumpulkan ? "Belum dikumpulkan." : "Tepat waktu.",
        },
        create: {
          assignmentId: assignment.id,
          studentId: student1.id,
          submittedAt: belumDikumpulkan ? null : submittedAt,
          nilai: belumDikumpulkan ? null : item.nilai1,
          catatan: belumDikumpulkan ? "Belum dikumpulkan." : "Tepat waktu.",
        },
      }),
      prisma.submission.upsert({
        where: {
          assignmentId_studentId: {
            assignmentId: assignment.id,
            studentId: student2.id,
          },
        },
        update: {
          submittedAt,
          nilai: item.nilai2,
          catatan: "Tepat waktu.",
        },
        create: {
          assignmentId: assignment.id,
          studentId: student2.id,
          submittedAt,
          nilai: item.nilai2,
          catatan: "Tepat waktu.",
        },
      }),
    ]);
  }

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

  await prisma.financeInvoice.upsert({
    where: { id: "seed-invoice-001" },
    update: {
      studentId: student1.id,
      jenis: "UKT",
      periode: "Ganjil 2026/2027",
      jumlah: 4500000,
      jatuhTempo: new Date("2026-09-10T00:00:00+07:00"),
      status: InvoiceStatus.PAID,
      jumlahDibayar: 4500000,
      catatan: "Dibayar melalui virtual account kampus.",
    },
    create: {
      id: "seed-invoice-001",
      studentId: student1.id,
      jenis: "UKT",
      periode: "Ganjil 2026/2027",
      jumlah: 4500000,
      jatuhTempo: new Date("2026-09-10T00:00:00+07:00"),
      status: InvoiceStatus.PAID,
      jumlahDibayar: 4500000,
      catatan: "Dibayar melalui virtual account kampus.",
    },
  });

  await prisma.financePayment.upsert({
    where: { id: "seed-payment-001" },
    update: {
      invoiceId: "seed-invoice-001",
      jumlah: 4500000,
      metode: PaymentMethod.VIRTUAL_ACCOUNT,
      referensi: "VA-2026-0001",
      tanggalBayar: new Date("2026-09-02T09:30:00+07:00"),
    },
    create: {
      id: "seed-payment-001",
      invoiceId: "seed-invoice-001",
      jumlah: 4500000,
      metode: PaymentMethod.VIRTUAL_ACCOUNT,
      referensi: "VA-2026-0001",
      tanggalBayar: new Date("2026-09-02T09:30:00+07:00"),
    },
  });

  await prisma.financeInvoice.upsert({
    where: { id: "seed-invoice-002" },
    update: {
      studentId: student2.id,
      jenis: "UKT",
      periode: "Ganjil 2026/2027",
      jumlah: 4200000,
      jatuhTempo: new Date("2026-09-10T00:00:00+07:00"),
      status: InvoiceStatus.UNPAID,
      jumlahDibayar: 0,
      catatan: "Menunggu pembayaran mahasiswa.",
    },
    create: {
      id: "seed-invoice-002",
      studentId: student2.id,
      jenis: "UKT",
      periode: "Ganjil 2026/2027",
      jumlah: 4200000,
      jatuhTempo: new Date("2026-09-10T00:00:00+07:00"),
      status: InvoiceStatus.UNPAID,
      jumlahDibayar: 0,
      catatan: "Menunggu pembayaran mahasiswa.",
    },
  });

  // Tagihan dengan sisa bayaran (PARTIAL) sengaja dimiliki mahasiswa jalur
  // mandiri. Mahasiswa penerima beasiswa (student1) hanya boleh memiliki
  // tagihan LUNAS/BEASISWA dengan sisa Rp0.
  await prisma.financeInvoice.upsert({
    where: { id: "seed-invoice-003" },
    update: {
      studentId: student2.id,
      jenis: "UKT",
      periode: "Ganjil 2026/2027 — termin 2",
      jumlah: 4500000,
      jatuhTempo: daysFromNow(9),
      status: InvoiceStatus.PARTIAL,
      jumlahDibayar: 1500000,
      catatan: "Sudah dibayar sebagian, sisa menunggu pelunasan.",
    },
    create: {
      id: "seed-invoice-003",
      studentId: student2.id,
      jenis: "UKT",
      periode: "Ganjil 2026/2027 — termin 2",
      jumlah: 4500000,
      jatuhTempo: daysFromNow(9),
      status: InvoiceStatus.PARTIAL,
      jumlahDibayar: 1500000,
      catatan: "Sudah dibayar sebagian, sisa menunggu pelunasan.",
    },
  });

  await prisma.financePayment.upsert({
    where: { id: "seed-payment-003" },
    update: {
      invoiceId: "seed-invoice-003",
      jumlah: 1500000,
      metode: PaymentMethod.TRANSFER,
      referensi: "TRX-2026-0003",
      tanggalBayar: daysFromNow(-2),
    },
    create: {
      id: "seed-payment-003",
      invoiceId: "seed-invoice-003",
      jumlah: 1500000,
      metode: PaymentMethod.TRANSFER,
      referensi: "TRX-2026-0003",
      tanggalBayar: daysFromNow(-2),
    },
  });

  const academicEvents = [
    {
      id: "seed-event-001",
      judul: "Masa Pengisian KRS",
      deskripsi: "Pengisian KRS daring melalui portal mahasiswa.",
      tipe: AcademicEventType.KRS,
      mulai: new Date("2026-08-03T00:00:00+07:00"),
      selesai: new Date("2026-08-14T23:59:59+07:00"),
      lokasi: "Portal SIAKAD",
    },
    {
      id: "seed-event-002",
      judul: "Ujian Tengah Semester",
      deskripsi: "Pelaksanaan UTS sesuai jadwal masing-masing program studi.",
      tipe: AcademicEventType.UTS,
      mulai: new Date("2026-10-12T00:00:00+07:00"),
      selesai: new Date("2026-10-23T23:59:59+07:00"),
      lokasi: "Gedung akademik",
    },
    {
      id: "seed-event-003",
      judul: "Ujian Akhir Semester",
      deskripsi: "Pelaksanaan UAS semester ganjil.",
      tipe: AcademicEventType.UAS,
      mulai: new Date("2026-12-21T00:00:00+07:00"),
      selesai: new Date("2027-01-08T23:59:59+07:00"),
      lokasi: "Gedung akademik",
    },
    {
      id: "seed-event-004",
      judul: "Libur Natal dan Tahun Baru",
      deskripsi: "Kegiatan perkuliahan diliburkan.",
      tipe: AcademicEventType.LIBUR,
      mulai: new Date("2026-12-24T00:00:00+07:00"),
      selesai: new Date("2027-01-01T23:59:59+07:00"),
      lokasi: null,
    },
    {
      id: "seed-event-005",
      lecturerId: lecturer.id,
      judul: "Konsultasi bimbingan akademik",
      deskripsi:
        "Sesi konsultasi pribadi dosen untuk mahasiswa bimbingan. Agenda ini hanya dapat diubah oleh dosen terkait.",
      tipe: AcademicEventType.EVENT,
      mulai: new Date("2026-12-10T09:00:00+07:00"),
      selesai: new Date("2026-12-10T11:00:00+07:00"),
      lokasi: "Ruang Dosen 2B",
    },
  ];

  await Promise.all(
    academicEvents.map((event) =>
      prisma.academicEvent.upsert({
        where: { id: event.id },
        update: event,
        create: event,
      }),
    ),
  );

  const [
    userCount,
    studentCount,
    parentCount,
    linkCount,
    gradeCount,
    logCount,
    courseCount,
    classCount,
    assignmentCount,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.student.count(),
    prisma.parent.count(),
    prisma.parentStudent.count(),
    prisma.grade.count(),
    prisma.behaviorLog.count(),
    prisma.course.count(),
    prisma.classSection.count(),
    prisma.assignment.count(),
  ]);

  console.log("\n✅ Seed selesai.\n");
  console.log(
    `Ringkasan: ${userCount} user, ${studentCount} mahasiswa, ${parentCount} orang tua, ` +
      `${linkCount} tautan anak, ${gradeCount} nilai, ${logCount} catatan perilaku, ` +
      `${courseCount} mata kuliah, ${classCount} kelas, ${assignmentCount} tugas.`,
  );

  console.table([
    {
      Peran: "ADMIN",
      Email: accounts.admin.email,
      "Nomor HP": "—",
      Password: accounts.admin.password,
    },
    {
      Peran: "DOSEN",
      Email: accounts.dosen.email,
      "Nomor HP": demoPhoneLabel(dosenPhone),
      Password: accounts.dosen.password,
    },
    {
      Peran: "MAHASISWA #1 (anak terdaftar)",
      Email: accounts.mahasiswa1.email,
      "Nomor HP": demoPhoneLabel(mhs1Phone),
      Password: accounts.mahasiswa1.password,
    },
    {
      Peran: "MAHASISWA #2 (bukan anak ortu demo)",
      Email: accounts.mahasiswa2.email,
      "Nomor HP": demoPhoneLabel(mhs2Phone),
      Password: accounts.mahasiswa2.password,
    },
    {
      Peran: "ORTU (hanya terhubung ke mahasiswa #1)",
      Email: accounts.ortu.email,
      "Nomor HP": demoPhoneLabel(ortuPhone),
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
