import "server-only";

import type {
  ClassCatalogRow,
  CourseCatalogRow,
} from "@/lib/dto";
import { prisma } from "@/lib/prisma";
import {
  dayLabel,
  schedulesOverlap,
  type ScheduleSlot,
} from "@/lib/schedule";

export async function getCourseCatalogForAdmin(): Promise<
  CourseCatalogRow[]
> {
  const courses = await prisma.course.findMany({
    orderBy: [{ semester: "asc" }, { kode: "asc" }],
    select: {
      id: true,
      kode: true,
      nama: true,
      sks: true,
      semester: true,
      prodi: true,
      createdAt: true,
      classes: {
        select: {
          _count: { select: { enrollments: true } },
        },
      },
    },
  });

  return courses.map((course) => ({
    id: course.id,
    kode: course.kode,
    nama: course.nama,
    sks: course.sks,
    semester: course.semester,
    prodi: course.prodi,
    classCount: course.classes.length,
    studentCount: course.classes.reduce(
      (total, classSection) => total + classSection._count.enrollments,
      0,
    ),
    createdAt: course.createdAt.toISOString(),
  }));
}

export async function getClassCatalogForAdmin(): Promise<ClassCatalogRow[]> {
  const classes = await prisma.classSection.findMany({
    orderBy: [
      { course: { semester: "asc" } },
      { course: { kode: "asc" } },
      { nama: "asc" },
    ],
    select: {
      id: true,
      nama: true,
      ruang: true,
      courseId: true,
      lecturerId: true,
      createdAt: true,
      course: {
        select: {
          kode: true,
          nama: true,
          sks: true,
          semester: true,
          prodi: true,
        },
      },
      lecturer: {
        select: {
          nama: true,
          identifierType: true,
          identifierNumber: true,
        },
      },
      schedules: {
        orderBy: [{ hari: "asc" }, { mulai: "asc" }],
        select: {
          id: true,
          hari: true,
          mulai: true,
          selesai: true,
          ruang: true,
        },
      },
      enrollments: {
        orderBy: { student: { nama: "asc" } },
        select: { studentId: true },
      },
    },
  });

  return classes.map((classSection) => ({
    id: classSection.id,
    nama: classSection.nama,
    ruang: classSection.ruang,
    courseId: classSection.courseId,
    courseKode: classSection.course.kode,
    courseNama: classSection.course.nama,
    courseSks: classSection.course.sks,
    courseSemester: classSection.course.semester,
    courseProdi: classSection.course.prodi,
    lecturerId: classSection.lecturerId,
    lecturerNama: classSection.lecturer.nama,
    lecturerIdentifierType: classSection.lecturer.identifierType,
    lecturerIdentifierNumber: classSection.lecturer.identifierNumber,
    schedules: classSection.schedules,
    studentIds: classSection.enrollments.map(
      (enrollment) => enrollment.studentId,
    ),
    studentCount: classSection.enrollments.length,
    createdAt: classSection.createdAt.toISOString(),
  }));
}

export async function getCatalogProdiOptions(): Promise<string[]> {
  const courses = await prisma.course.findMany({
    distinct: ["prodi"],
    orderBy: { prodi: "asc" },
    select: { prodi: true },
  });

  return [
    ...new Set([
      ...courses.map((course) => course.prodi),
      "Teknik Informatika",
      "Sistem Informasi",
    ]),
  ].sort((a, b) => a.localeCompare(b, "id"));
}

/**
 * Memastikan jadwal kelas tidak bertabrakan dengan jadwal lain, baik dari sisi
 * dosen pengampu maupun ruangan pada hari dan jam yang sama.
 */
export async function findClassScheduleConflict({
  lecturerId,
  schedules,
  excludeClassId,
}: {
  lecturerId: string;
  schedules: ScheduleSlot[];
  excludeClassId?: string;
}): Promise<string | null> {
  for (let index = 0; index < schedules.length; index += 1) {
    for (let next = index + 1; next < schedules.length; next += 1) {
      if (schedulesOverlap(schedules[index], schedules[next])) {
        return `Jadwal pada hari ${dayLabel(schedules[index].hari)} saling bertabrakan. Pisahkan jam mulai dan selesai antarjadwal kelas.`;
      }
    }
  }

  if (schedules.length === 0) {
    return null;
  }

  const days = [...new Set(schedules.map((schedule) => schedule.hari))];

  const existingSchedules = await prisma.classSchedule.findMany({
    where: {
      hari: { in: days },
      ...(excludeClassId ? { classId: { not: excludeClassId } } : {}),
    },
    select: {
      hari: true,
      mulai: true,
      selesai: true,
      ruang: true,
      classSection: {
        select: {
          lecturerId: true,
          nama: true,
          course: { select: { nama: true } },
          lecturer: { select: { nama: true } },
        },
      },
    },
  });

  for (const schedule of schedules) {
    for (const existing of existingSchedules) {
      if (!schedulesOverlap(schedule, existing)) {
        continue;
      }

      const sameLecturer =
        existing.classSection.lecturerId === lecturerId;
      const sameRoom =
        existing.ruang.trim().toLowerCase() ===
        schedule.ruang.trim().toLowerCase();

      if (sameLecturer) {
        return `Dosen ${existing.classSection.lecturer.nama} sudah mengajar ${existing.classSection.course.nama} (${existing.classSection.nama}) pada ${dayLabel(existing.hari)} ${existing.mulai}–${existing.selesai}.`;
      }

      if (sameRoom) {
        return `Ruang ${existing.ruang} sudah dipakai ${existing.classSection.course.nama} (${existing.classSection.nama}) pada ${dayLabel(existing.hari)} ${existing.mulai}–${existing.selesai}.`;
      }
    }
  }

  return null;
}
