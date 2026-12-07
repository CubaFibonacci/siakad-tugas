import "server-only";

import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { resolveOrtuChild } from "@/lib/data/ortu";
import { parseSemesterParam, semesterOptionsFor } from "@/lib/semester";
import type { ChildOption } from "@/lib/dto";

export type AcademicSearchParams = Promise<{
  anak?: string | string[];
  semester?: string | string[];
}>;

export type StudentPageContext =
  | { state: "no-profile" }
  | {
      state: "ok";
      student: {
        id: string;
        nim: string;
        nik: string;
        nama: string;
        prodi: string;
        semester: number;
      };
      semester: number;
      semesters: number[];
    };

export async function getStudentPageContext(
  searchParams: AcademicSearchParams,
): Promise<StudentPageContext> {
  const user = await requireRole("MAHASISWA");

  const student = await prisma.student.findUnique({
    where: { userId: user.id },
    select: {
      id: true,
      nim: true,
      nik: true,
      nama: true,
      prodi: true,
      semester: true,
    },
  });

  if (!student) {
    return { state: "no-profile" };
  }

  const params = await searchParams;
  const semester = parseSemesterParam(params.semester, student.semester);

  return {
    state: "ok",
    student,
    semester,
    semesters: semesterOptionsFor(student.semester),
  };
}

export type OrtuPageContext =
  | { state: "no-profile" }
  | { state: "no-children" }
  | { state: "denied"; children: ChildOption[] }
  | {
      state: "ok";
      children: ChildOption[];
      selected: ChildOption;
      semester: number;
      semesters: number[];
    };

export async function getOrtuPageContext(
  searchParams: AcademicSearchParams,
): Promise<OrtuPageContext> {
  const user = await requireRole("ORTU");

  if (!user.parentId) {
    return { state: "no-profile" };
  }

  const params = await searchParams;
  const requested =
    typeof params.anak === "string" ? params.anak.trim() : undefined;

  const resolution = await resolveOrtuChild(
    user.parentId,
    user.id,
    requested || undefined,
  );

  if (resolution.children.length === 0) {
    return { state: "no-children" };
  }

  if (resolution.denied || !resolution.selected) {
    return { state: "denied", children: resolution.children };
  }

  const selected = resolution.selected;
  const semester = parseSemesterParam(params.semester, selected.semester);

  return {
    state: "ok",
    children: resolution.children,
    selected,
    semester,
    semesters: semesterOptionsFor(selected.semester),
  };
}
