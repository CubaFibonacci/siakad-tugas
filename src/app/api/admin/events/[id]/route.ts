import { recordAuditEvent } from "@/lib/audit/log";
import { requireApiRole } from "@/lib/auth/api";
import { prisma } from "@/lib/prisma";
import {
  readJsonBody,
  rejectCrossOrigin,
  validationError,
} from "@/lib/api/request";
import { jsonError, jsonOk } from "@/lib/api/response";
import { revalidateDashboardData } from "@/lib/revalidate";
import { updateAcademicEventSchema } from "@/lib/validation/events";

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

  const parsed = updateAcademicEventSchema.safeParse(body.value);
  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const target = await prisma.academicEvent.findUnique({
    where: { id },
    select: { id: true, mulai: true, selesai: true },
  });

  if (!target) {
    return jsonError("Event akademik tidak ditemukan.", 404);
  }

  const data = parsed.data;
  const nextMulai = data.mulai ?? target.mulai;
  const nextSelesai =
    data.selesai !== undefined ? data.selesai : target.selesai;

  if (nextSelesai && nextSelesai < nextMulai) {
    return jsonError(
      "Tanggal selesai tidak boleh sebelum tanggal mulai.",
      400,
    );
  }

  await prisma.academicEvent.update({
    where: { id },
    data: {
      ...(data.judul !== undefined ? { judul: data.judul } : {}),
      ...(data.deskripsi !== undefined ? { deskripsi: data.deskripsi } : {}),
      ...(data.tipe !== undefined ? { tipe: data.tipe } : {}),
      ...(data.mulai !== undefined ? { mulai: data.mulai } : {}),
      ...(data.selesai !== undefined ? { selesai: data.selesai } : {}),
      ...(data.lokasi !== undefined ? { lokasi: data.lokasi } : {}),
    },
  });

  await recordAuditEvent({
    action: "ACADEMIC_EVENT_UPDATE",
    actor: auth.user,
    entityType: "academic_event",
    entityId: id,
    metadata: {
      changedFields: Object.keys(data).sort().join(","),
    },
    request,
  });

  revalidateDashboardData();

  return jsonOk({ id });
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
  const target = await prisma.academicEvent.findUnique({
    where: { id },
    select: { id: true, judul: true, tipe: true },
  });

  if (!target) {
    return jsonError("Event akademik tidak ditemukan.", 404);
  }

  await prisma.academicEvent.delete({ where: { id } });

  await recordAuditEvent({
    action: "ACADEMIC_EVENT_DELETE",
    actor: auth.user,
    entityType: "academic_event",
    entityId: id,
    metadata: { judul: target.judul, tipe: target.tipe },
    request,
  });

  revalidateDashboardData();

  return jsonOk({ id, deleted: true });
}
