import { recordAuditEvent } from "@/lib/audit/log";
import { requireApiRole } from "@/lib/auth/api";
import { prisma } from "@/lib/prisma";
import {
  readJsonBody,
  rejectCrossOrigin,
  validationError,
} from "@/lib/api/request";
import { jsonError, jsonOk } from "@/lib/api/response";
import {
  revalidateDosenData,
  revalidateMahasiswaData,
  revalidateOrtuData,
} from "@/lib/revalidate";
import { updateAssignmentSchema } from "@/lib/validation/academic";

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

  const parsed = updateAssignmentSchema.safeParse(body.value);
  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const { id } = await params;
  const data = parsed.data;

  const existing = await prisma.assignment.findFirst({
    where: { id, classSection: { lecturerId: auth.user.lecturerId } },
    select: { id: true, classId: true },
  });

  if (!existing) {
    return jsonError("Tugas tidak ditemukan atau bukan tugas Anda.", 404);
  }

  let targetClassId = existing.classId;

  if (data.classId !== undefined && data.classId !== existing.classId) {
    const classSection = await prisma.classSection.findFirst({
      where: { id: data.classId, lecturerId: auth.user.lecturerId },
      select: { id: true },
    });

    if (!classSection) {
      return jsonError(
        "Kelas tidak ditemukan atau bukan kelas yang Anda ampu.",
        404,
      );
    }

    targetClassId = classSection.id;
  }

  const assignment = await prisma.assignment.update({
    where: { id: existing.id },
    data: {
      classId: targetClassId,
      ...(data.judul !== undefined ? { judul: data.judul } : {}),
      ...(data.deskripsi !== undefined
        ? { deskripsi: data.deskripsi.trim() || null }
        : {}),
      ...(data.deadline !== undefined ? { deadline: data.deadline } : {}),
    },
    select: {
      id: true,
      classId: true,
      judul: true,
      deskripsi: true,
      deadline: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  await recordAuditEvent({
    action: "ASSIGNMENT_UPDATE",
    actor: auth.user,
    entityType: "assignment",
    entityId: assignment.id,
    metadata: {
      classId: assignment.classId,
      judul: assignment.judul,
      changedFields: Object.keys(data).sort().join(","),
    },
    request,
  });

  revalidateDosenData();
  revalidateMahasiswaData();
  revalidateOrtuData();

  return jsonOk({
    ...assignment,
    deadline: assignment.deadline.toISOString(),
    createdAt: assignment.createdAt.toISOString(),
    updatedAt: assignment.updatedAt.toISOString(),
  });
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

  const deleted = await prisma.assignment.deleteMany({
    where: { id, classSection: { lecturerId: auth.user.lecturerId } },
  });

  if (deleted.count === 0) {
    return jsonError("Tugas tidak ditemukan atau bukan tugas Anda.", 404);
  }

  await recordAuditEvent({
    action: "ASSIGNMENT_DELETE",
    actor: auth.user,
    entityType: "assignment",
    entityId: id,
    request,
  });

  revalidateDosenData();
  revalidateMahasiswaData();
  revalidateOrtuData();

  return jsonOk({ id, deleted: true });
}
