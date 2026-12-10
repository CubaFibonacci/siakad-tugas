import { recordAuditEvent } from "@/lib/audit/log";
import { requireApiRole } from "@/lib/auth/api";
import { prisma } from "@/lib/prisma";
import {
  readJsonBody,
  rejectCrossOrigin,
  validationError,
} from "@/lib/api/request";
import { jsonError, jsonOk } from "@/lib/api/response";
import { prismaErrorCode } from "@/lib/api/prisma-errors";
import { saveAttendanceSchema } from "@/lib/validation/attendance";

export async function POST(request: Request) {
  const originError = rejectCrossOrigin(request);
  if (originError) {
    return originError;
  }

  const auth = await requireApiRole("DOSEN");
  if (!auth.ok) {
    return auth.response;
  }

  if (!auth.user.lecturerId) {
    return jsonError("Profil dosen tidak ditemukan.", 403);
  }

  const body = await readJsonBody(request);
  if (!body.ok) {
    return jsonError("Format permintaan tidak valid.", 400);
  }

  const parsed = saveAttendanceSchema.safeParse(body.value);
  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const { classId, pertemuan, tanggal, entries } = parsed.data;

  const classSection = await prisma.classSection.findFirst({
    where: { id: classId, lecturerId: auth.user.lecturerId },
    select: {
      id: true,
      enrollments: { select: { studentId: true } },
    },
  });

  if (!classSection) {
    return jsonError(
      "Kelas tidak ditemukan atau bukan kelas yang Anda ampu.",
      404,
    );
  }

  const enrolledStudentIds = new Set(
    classSection.enrollments.map((enrollment) => enrollment.studentId),
  );
  const notEnrolled = entries.find(
    (entry) => !enrolledStudentIds.has(entry.studentId),
  );

  if (notEnrolled) {
    return jsonError(
      "Ada mahasiswa yang tidak terdaftar pada kelas ini. Muat ulang halaman lalu coba lagi.",
      400,
    );
  }

  const studentIds = entries.map((entry) => entry.studentId);

  try {
    await prisma.$transaction(async (tx) => {
      // Bersihkan baris lama yang belum memiliki nomor pertemuan agar
      // tidak bentrok dengan unique constraint tanggal.
      await tx.attendance.deleteMany({
        where: {
          classId,
          studentId: { in: studentIds },
          pertemuan: null,
          tanggal,
        },
      });

      for (const entry of entries) {
        await tx.attendance.upsert({
          where: {
            classId_studentId_pertemuan: {
              classId,
              studentId: entry.studentId,
              pertemuan,
            },
          },
          update: {
            tanggal,
            status: entry.status,
            catatan: entry.catatan?.trim() || null,
          },
          create: {
            classId,
            studentId: entry.studentId,
            pertemuan,
            tanggal,
            status: entry.status,
            catatan: entry.catatan?.trim() || null,
          },
        });
      }
    });
  } catch (error) {
    if (prismaErrorCode(error) === "P2002") {
      return jsonError(
        "Tanggal ini sudah dipakai pada pertemuan lain. Pilih tanggal berbeda atau perbarui pertemuan tersebut.",
        409,
      );
    }

    throw error;
  }

  await recordAuditEvent({
    action: "ATTENDANCE_SAVE",
    actor: auth.user,
    entityType: "attendance",
    entityId: `${classId}:${pertemuan}`,
    metadata: {
      classId,
      pertemuan,
      tanggal: tanggal.toISOString(),
      studentCount: entries.length,
    },
    request,
  });

  return jsonOk({ classId, pertemuan, saved: entries.length });
}
