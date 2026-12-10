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
import { revalidateDosenData, revalidateMahasiswaData, revalidateOrtuData } from "@/lib/revalidate";
import { updateGradeSchema } from "@/lib/validation/academic";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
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

  const parsed = updateGradeSchema.safeParse(body.value);
  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const { id } = await params;
  const data = parsed.data;

  const existing = await prisma.grade.findFirst({
    where: { id, lecturerId: auth.user.lecturerId },
    select: { id: true, nilaiAngka: true },
  });

  if (!existing) {
    return jsonError("Nilai tidak ditemukan.", 404);
  }

  try {
    const grade = await prisma.grade.update({
      where: { id: existing.id },
      data: {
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
      select: {
        id: true,
        studentId: true,
        mataKuliah: true,
        nilaiAngka: true,
        nilaiHuruf: true,
        semester: true,
      },
    });

    await recordAuditEvent({
      action: "GRADE_UPDATE",
      actor: auth.user,
      entityType: "grade",
      entityId: grade.id,
      metadata: {
        studentId: grade.studentId,
        changedFields: Object.keys(data).sort().join(","),
      },
      request,
    });

    revalidateDosenData();
    revalidateMahasiswaData();
    revalidateOrtuData();

    return jsonOk(grade);
  } catch (error) {
    if (prismaErrorCode(error) === "P2002") {
      return jsonError(
        "Perubahan ini bentrok dengan nilai lain untuk mahasiswa, mata kuliah, dan semester yang sama.",
        409,
      );
    }

    console.error("Gagal memperbarui nilai:", error);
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

  const auth = await requireApiRole("DOSEN");
  if (!auth.ok) {
    return auth.response;
  }

  if (!auth.user.lecturerId) {
    return jsonError("Profil dosen tidak ditemukan.", 403);
  }

  const { id } = await params;

  const deleted = await prisma.grade.deleteMany({
    where: { id, lecturerId: auth.user.lecturerId },
  });

  if (deleted.count === 0) {
    return jsonError("Nilai tidak ditemukan.", 404);
  }

  await recordAuditEvent({
    action: "GRADE_DELETE",
    actor: auth.user,
    entityType: "grade",
    entityId: id,
    request,
  });

  revalidateDosenData();
  revalidateMahasiswaData();
  revalidateOrtuData();

  return jsonOk({ id, deleted: true });
}
