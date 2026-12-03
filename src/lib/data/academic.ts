import "server-only";

import { averageScore } from "@/lib/academic";
import type {
  BehaviorRow,
  ChildOption,
  DosenStudentRow,
  GradeRow,
} from "@/lib/dto";
import { prisma } from "@/lib/prisma";

type GradeQueryRow = {
  id: string;
  studentId: string;
  mataKuliah: string;
  nilaiAngka: number;
  nilaiHuruf: string;
  semester: number;
  updatedAt: Date;
  student: { nim: string; nama: string };
  lecturer: { nama: string };
};

function mapGrade(row: GradeQueryRow): GradeRow {
  return {
    id: row.id,
    studentId: row.studentId,
    studentNim: row.student.nim,
    studentNama: row.student.nama,
    mataKuliah: row.mataKuliah,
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
  mataKuliah: true,
  nilaiAngka: true,
  nilaiHuruf: true,
  semester: true,
  updatedAt: true,
  student: { select: { nim: true, nama: true } },
  lecturer: { select: { nama: true } },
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

export async function getStudentsForDosen(): Promise<DosenStudentRow[]> {
  const students = await prisma.student.findMany({
    orderBy: { nama: "asc" },
    select: {
      id: true,
      nim: true,
      nama: true,
      prodi: true,
      semester: true,
      grades: { select: { nilaiAngka: true } },
      _count: { select: { behaviorLogs: true } },
    },
  });

  return students.map((student) => ({
    id: student.id,
    nim: student.nim,
    nama: student.nama,
    prodi: student.prodi,
    semester: student.semester,
    gradeCount: student.grades.length,
    behaviorCount: student._count.behaviorLogs,
    averageScore: averageScore(student.grades.map((grade) => grade.nilaiAngka)),
  }));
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
