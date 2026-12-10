import { recordAuditEvent } from "@/lib/audit/log";
import { requireApiRole } from "@/lib/auth/api";
import { prisma } from "@/lib/prisma";
import { prismaErrorCode } from "@/lib/api/prisma-errors";
import {
  readJsonBody,
  rejectCrossOrigin,
  validationError,
} from "@/lib/api/request";
import { jsonError, jsonOk } from "@/lib/api/response";
import { findClassScheduleConflict } from "@/lib/data/catalog";
import { updateClassSchema } from "@/lib/validation/catalog";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const originError = rejectCrossOrigin(request);
  if (originError) {
    return originError;
  }

  const auth = await requireApiRole("ADMIN");
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await params;

  const body = await readJsonBody(request);
  if (!body.ok) {
    return jsonError("Format permintaan tidak valid.", 400);
  }

  const parsed = updateClassSchema.safeParse(body.value);
  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const data = parsed.data;

  const target = await prisma.classSection.findUnique({
    where: { id },
    select: {
      id: true,
      nama: true,
      lecturerId: true,
      courseId: true,
      course: { select: { kode: true, nama: true } },
      lecturer: { select: { nama: true } },
    },
  });

  if (!target) {
    return jsonError("Kelas tidak ditemukan.", 404);
  }

  const [course, lecturer] = await Promise.all([
    prisma.course.findUnique({
      where: { id: data.courseId },
      select: { id: true, kode: true, nama: true },
    }),
    prisma.lecturer.findUnique({
      where: { id: data.lecturerId },
      select: { id: true, nama: true },
    }),
  ]);

  if (!course) {
    return jsonError("Mata kuliah tidak ditemukan.", 404);
  }

  if (!lecturer) {
    return jsonError("Dosen pengampu tidak ditemukan.", 404);
  }

  if (data.studentIds.length > 0) {
    const students = await prisma.student.findMany({
      where: { id: { in: data.studentIds } },
      select: { id: true },
    });

    if (students.length !== data.studentIds.length) {
      return jsonError(
        "Beberapa mahasiswa yang dipilih tidak ditemukan.",
        400,
      );
    }
  }

  const conflict = await findClassScheduleConflict({
    lecturerId: data.lecturerId,
    schedules: data.schedules,
    excludeClassId: id,
  });

  if (conflict) {
    return jsonError(conflict, 409);
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.classSection.update({
        where: { id },
        data: {
          courseId: data.courseId,
          lecturerId: data.lecturerId,
          nama: data.nama,
          ruang: data.schedules[0]?.ruang ?? null,
        },
      });

      await tx.classSchedule.deleteMany({ where: { classId: id } });

      await tx.classSchedule.createMany({
        data: data.schedules.map((schedule) => ({
          classId: id,
          hari: schedule.hari,
          mulai: schedule.mulai,
          selesai: schedule.selesai,
          ruang: schedule.ruang,
        })),
      });

      if (data.studentIds.length > 0) {
        await tx.enrollment.deleteMany({
          where: {
            classId: id,
            studentId: { notIn: data.studentIds },
          },
        });

        await tx.enrollment.createMany({
          data: data.studentIds.map((studentId) => ({
            classId: id,
            studentId,
          })),
          skipDuplicates: true,
        });
      } else {
        await tx.enrollment.deleteMany({ where: { classId: id } });
      }

      // Nilai yang sudah melekat pada kelas ikut berpindah ke dosen pengampu
      // baru agar langsung muncul pada menu Input Nilai dosen tersebut.
      await tx.grade.updateMany({
        where: { classId: id },
        data: { lecturerId: data.lecturerId },
      });
    });

    await recordAuditEvent({
      action: "CLASS_UPDATE",
      actor: auth.user,
      entityType: "class_section",
      entityId: id,
      metadata: {
        courseKode: course.kode,
        courseNama: course.nama,
        className: data.nama,
        lecturerNama: lecturer.nama,
        previousLecturerNama: target.lecturer.nama,
        lecturerChanged: target.lecturerId !== data.lecturerId,
        courseChanged: target.courseId !== data.courseId,
        studentCount: data.studentIds.length,
        scheduleCount: data.schedules.length,
      },
      request,
    });

    return jsonOk({ id });
  } catch (error) {
    if (prismaErrorCode(error) === "P2002") {
      return jsonError(
        "Nama kelas sudah digunakan untuk mata kuliah ini.",
        409,
      );
    }

    console.error("Gagal memperbarui kelas:", error);
    return jsonError("Gagal memperbarui kelas.", 500);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const originError = rejectCrossOrigin(request);
  if (originError) {
    return originError;
  }

  const auth = await requireApiRole("ADMIN");
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await params;

  const target = await prisma.classSection.findUnique({
    where: { id },
    select: {
      id: true,
      nama: true,
      course: { select: { kode: true, nama: true } },
      lecturer: { select: { nama: true } },
      _count: {
        select: {
          enrollments: true,
          schedules: true,
          assignments: true,
          grades: true,
        },
      },
    },
  });

  if (!target) {
    return jsonError("Kelas tidak ditemukan.", 404);
  }

  await prisma.classSection.delete({ where: { id } });

  await recordAuditEvent({
    action: "CLASS_DELETE",
    actor: auth.user,
    entityType: "class_section",
    entityId: id,
    metadata: {
      courseKode: target.course.kode,
      courseNama: target.course.nama,
      className: target.nama,
      lecturerNama: target.lecturer.nama,
      studentCount: target._count.enrollments,
      scheduleCount: target._count.schedules,
      assignmentCount: target._count.assignments,
      gradeCount: target._count.grades,
    },
    request,
  });

  return jsonOk({
    id,
    deleted: true,
    studentCount: target._count.enrollments,
  });
}
