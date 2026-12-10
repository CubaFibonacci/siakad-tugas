import { recordAuditEvent } from "@/lib/audit/log";
import { requireApiRole } from "@/lib/auth/api";
import { prisma } from "@/lib/prisma";
import {
  readJsonBody,
  rejectCrossOrigin,
  validationError,
} from "@/lib/api/request";
import { jsonError, jsonOk } from "@/lib/api/response";
import { revalidateDosenData, revalidateMahasiswaData, revalidateOrtuData } from "@/lib/revalidate";
import { updateBehaviorSchema } from "@/lib/validation/academic";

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

  const parsed = updateBehaviorSchema.safeParse(body.value);
  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const { id } = await params;
  const data = parsed.data;

  const existing = await prisma.behaviorLog.findFirst({
    where: { id, lecturerId: auth.user.lecturerId },
    select: { id: true },
  });

  if (!existing) {
    return jsonError("Catatan perilaku tidak ditemukan.", 404);
  }

  const log = await prisma.behaviorLog.update({
    where: { id: existing.id },
    data: {
      ...(data.tanggal !== undefined ? { tanggal: data.tanggal } : {}),
      ...(data.kategori !== undefined ? { kategori: data.kategori } : {}),
      ...(data.deskripsi !== undefined ? { deskripsi: data.deskripsi } : {}),
    },
    select: {
      id: true,
      studentId: true,
      tanggal: true,
      kategori: true,
      deskripsi: true,
    },
  });

  await recordAuditEvent({
    action: "BEHAVIOR_UPDATE",
    actor: auth.user,
    entityType: "behavior",
    entityId: log.id,
    metadata: {
      studentId: log.studentId,
      changedFields: Object.keys(data).sort().join(","),
    },
    request,
  });

  revalidateDosenData();
  revalidateMahasiswaData();
  revalidateOrtuData();

  return jsonOk({
    ...log,
    tanggal: log.tanggal.toISOString(),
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

  const deleted = await prisma.behaviorLog.deleteMany({
    where: { id, lecturerId: auth.user.lecturerId },
  });

  if (deleted.count === 0) {
    return jsonError("Catatan perilaku tidak ditemukan.", 404);
  }

  await recordAuditEvent({
    action: "BEHAVIOR_DELETE",
    actor: auth.user,
    entityType: "behavior",
    entityId: id,
    request,
  });

  revalidateDosenData();
  revalidateMahasiswaData();
  revalidateOrtuData();

  return jsonOk({ id, deleted: true });
}
