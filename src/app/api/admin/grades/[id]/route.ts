import { toGradeLetter } from "@/lib/academic";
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
import { revalidateDashboardData } from "@/lib/revalidate";
import { updateAdminGradeSchema } from "@/lib/validation/academic";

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

  const parsed = updateAdminGradeSchema.safeParse(body.value);
  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const target = await prisma.grade.findUnique({
    where: { id },
    select: {
      id: true,
      studentId: true,
      lecturerId: true,
      mataKuliah: true,
      nilaiAngka: true,
      semester: true,
    },
  });

  if (!target) {
    return jsonError("Nilai tidak ditemukan.", 404);
  }

  const data = parsed.data;

  const [student, lecturer] = await Promise.all([
    data.studentId
      ? prisma.student.findUnique({
          where: { id: data.studentId },
          select: { id: true },
        })
      : Promise.resolve(true),
    data.lecturerId
      ? prisma.lecturer.findUnique({
          where: { id: data.lecturerId },
          select: { id: true },
        })
      : Promise.resolve(true),
  ]);

  if (!student) {
    return jsonError("Mahasiswa tidak ditemukan.", 404);
  }
  if (!lecturer) {
    return jsonError("Dosen tidak ditemukan.", 404);
  }

  try {
    await prisma.grade.update({
      where: { id },
      data: {
        ...(data.studentId !== undefined ? { studentId: data.studentId } : {}),
        ...(data.lecturerId !== undefined
          ? { lecturerId: data.lecturerId }
          : {}),
        ...(data.mataKuliah !== undefined
          ? { mataKuliah: data.mataKuliah }
          : {}),
        ...(data.nilaiAngka !== undefined
          ? {
              nilaiAngka: data.nilaiAngka,
              nilaiHuruf: toGradeLetter(data.nilaiAngka),
            }
          : {}),
        ...(data.semester !== undefined ? { semester: data.semester } : {}),
      },
    });

    await recordAuditEvent({
      action: "GRADE_UPDATE",
      actor: auth.user,
      entityType: "grade",
      entityId: id,
      metadata: {
        studentId: data.studentId ?? target.studentId,
        mataKuliah: data.mataKuliah ?? target.mataKuliah,
        semester: data.semester ?? target.semester,
        changedFields: Object.keys(data).sort().join(","),
      },
      request,
    });

    revalidateDashboardData();

    return jsonOk({ id });
  } catch (error) {
    if (prismaErrorCode(error) === "P2002") {
      return jsonError(
        "Nilai untuk mahasiswa, mata kuliah, dan semester ini sudah ada.",
        409,
      );
    }

    console.error("Gagal memperbarui nilai (admin):", error);
    return jsonError("Gagal memperbarui nilai.", 500);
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
  const target = await prisma.grade.findUnique({
    where: { id },
    select: {
      id: true,
      studentId: true,
      mataKuliah: true,
      semester: true,
    },
  });

  if (!target) {
    return jsonError("Nilai tidak ditemukan.", 404);
  }

  await prisma.grade.delete({ where: { id } });

  await recordAuditEvent({
    action: "GRADE_DELETE",
    actor: auth.user,
    entityType: "grade",
    entityId: id,
    metadata: {
      studentId: target.studentId,
      mataKuliah: target.mataKuliah,
      semester: target.semester,
    },
    request,
  });

  revalidateDashboardData();

  return jsonOk({ id, deleted: true });
}
