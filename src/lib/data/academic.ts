import "server-only";

import type {
  BehaviorRow,
  ChildOption,
  DosenStudentRow,
  GradeRow,
  LecturerOption,
  StudentOption,
} from "@/lib/dto";
import { prisma } from "@/lib/prisma";

type GradeQueryRow = {
  id: string;
  studentId: string;
  lecturerId: string;
  classId: string | null;
  courseId: string | null;
  mataKuliah: string;
  sks: number;
  nilaiAngka: number;
  nilaiHuruf: string;
  semester: number;
  updatedAt: Date;
  student: { nim: string; nama: string };
  lecturer: { nama: string };
  classSection: { nama: string } | null;
  course: { kode: string } | null;
};

function mapGrade(row: GradeQueryRow): GradeRow {
  return {
    id: row.id,
    studentId: row.studentId,
    studentNim: row.student.nim,
    studentNama: row.student.nama,
    lecturerId: row.lecturerId,
    classId: row.classId,
    courseId: row.courseId,
    className: row.classSection?.nama ?? null,
    courseKode: row.course?.kode ?? null,
    mataKuliah: row.mataKuliah,
    sks: row.sks,
    nilaiAngka: row.nilaiAngka,
    nilaiHuruf: row.nilaiHuruf,
    semester: row.semester,
    lecturerNama: row.lecturer.nama,
    updatedAt: row.updatedAt.toISOString(),
  };
}

const gradeSelect = {
  id: true,
  studentId: true,
  lecturerId: true,
  classId: true,
  courseId: true,
  mataKuliah: true,
  sks: true,
  nilaiAngka: true,
  nilaiHuruf: true,
  semester: true,
  updatedAt: true,
  student: { select: { nim: true, nama: true } },
  lecturer: { select: { nama: true } },
  classSection: { select: { nama: true } },
  course: { select: { kode: true } },
} as const;

const behaviorSelect = {
  id: true,
  studentId: true,
  tanggal: true,
  kategori: true,
  deskripsi: true,
  createdAt: true,
  student: { select: { nim: true, nama: true } },
  lecturer: { select: { nama: true } },
} as const;

type BehaviorQueryRow = {
  id: string;
  studentId: string;
  tanggal: Date;
  kategori: BehaviorRow["kategori"];
  deskripsi: string;
  createdAt: Date;
  student: { nim: string; nama: string };
  lecturer: { nama: string };
};

function mapBehavior(row: BehaviorQueryRow): BehaviorRow {
  return {
    id: row.id,
    studentId: row.studentId,
    studentNim: row.student.nim,
    studentNama: row.student.nama,
    tanggal: row.tanggal.toISOString(),
    kategori: row.kategori,
    deskripsi: row.deskripsi,
    lecturerNama: row.lecturer.nama,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function getGradesForStudent(
  studentId: string,
): Promise<GradeRow[]> {
  const grades = await prisma.grade.findMany({
    where: { studentId },
    orderBy: [{ semester: "asc" }, { mataKuliah: "asc" }],
    select: gradeSelect,
  });

  return grades.map(mapGrade);
}

export async function getGradesForLecturer(
  lecturerId: string,
): Promise<GradeRow[]> {
  const grades = await prisma.grade.findMany({
    where: { lecturerId },
    orderBy: [{ semester: "desc" }, { student: { nama: "asc" } }],
    select: gradeSelect,
  });

  return grades.map(mapGrade);
}

export async function getAllGradesForAdmin(): Promise<GradeRow[]> {
  const grades = await prisma.grade.findMany({
    orderBy: [
      { semester: "desc" },
      { mataKuliah: "asc" },
      { student: { nama: "asc" } },
    ],
    select: gradeSelect,
  });

  return grades.map(mapGrade);
}

export async function getLecturerOptions(): Promise<LecturerOption[]> {
  return prisma.lecturer.findMany({
    orderBy: { nama: "asc" },
    select: {
      id: true,
      nama: true,
      identifierType: true,
      identifierNumber: true,
      employmentStatus: true,
    },
  });
}

export async function getBehaviorForStudent(
  studentId: string,
): Promise<BehaviorRow[]> {
  const logs = await prisma.behaviorLog.findMany({
    where: { studentId },
    orderBy: { tanggal: "desc" },
    select: behaviorSelect,
  });

  return logs.map(mapBehavior);
}

export async function getBehaviorForLecturer(
  lecturerId: string,
): Promise<BehaviorRow[]> {
  const logs = await prisma.behaviorLog.findMany({
    where: { lecturerId },
    orderBy: { tanggal: "desc" },
    select: behaviorSelect,
  });

  return logs.map(mapBehavior);
}

export async function getStudentOptionsForLecturer(
  lecturerId: string,
): Promise<StudentOption[]> {
  const enrolledStudents = await prisma.student.findMany({
    where: {
      enrollments: {
        some: { classSection: { lecturerId } },
      },
    },
    orderBy: { nama: "asc" },
    select: {
      id: true,
      nim: true,
      nama: true,
      prodi: true,
      semester: true,
    },
  });

  if (enrolledStudents.length > 0) {
    return enrolledStudents;
  }

  // Data lama: kelas/enrollment belum tersedia. Tetap batasi pilihan ke
  // mahasiswa yang memiliki riwayat nilai atau catatan dengan dosen ini.
  return prisma.student.findMany({
    where: {
      OR: [
        { grades: { some: { lecturerId } } },
        { behaviorLogs: { some: { lecturerId } } },
      ],
    },
    orderBy: { nama: "asc" },
    select: {
      id: true,
      nim: true,
      nama: true,
      prodi: true,
      semester: true,
    },
  });
}

export async function getStudentsForDosen(
  lecturerId?: string,
): Promise<DosenStudentRow[]> {
  const [students, gradeStats] = await Promise.all([
    prisma.student.findMany({
      where: lecturerId
        ? {
            OR: [
              {
                enrollments: {
                  some: { classSection: { lecturerId } },
                },
              },
              { grades: { some: { lecturerId } } },
              { behaviorLogs: { some: { lecturerId } } },
            ],
          }
        : undefined,
      orderBy: { nama: "asc" },
      select: {
        id: true,
        nim: true,
        nama: true,
        prodi: true,
        semester: true,
        _count: { select: { behaviorLogs: true } },
      },
    }),
    prisma.grade.groupBy({
      by: ["studentId"],
      _count: { _all: true },
      _avg: { nilaiAngka: true },
    }),
  ]);

  const statsByStudent = new Map(
    gradeStats.map((stat) => [
      stat.studentId,
      {
        gradeCount: stat._count._all,
        averageScore: stat._avg.nilaiAngka,
      },
    ]),
  );

  return students.map((student) => {
    const stat = statsByStudent.get(student.id);
    return {
      id: student.id,
      nim: student.nim,
      nama: student.nama,
      prodi: student.prodi,
      semester: student.semester,
      gradeCount: stat?.gradeCount ?? 0,
      behaviorCount: student._count.behaviorLogs,
      averageScore: stat?.averageScore ?? null,
    };
  });
}

export async function getParentChildren(
  parentId: string,
): Promise<ChildOption[]> {
  const links = await prisma.parentStudent.findMany({
    where: { parentId },
    orderBy: { student: { nama: "asc" } },
    select: {
      student: {
        select: {
          id: true,
          nim: true,
          nama: true,
          prodi: true,
          semester: true,
        },
      },
    },
  });

  return links.map((link) => link.student);
}
