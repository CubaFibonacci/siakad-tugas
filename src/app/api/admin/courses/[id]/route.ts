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
import { updateCourseSchema } from "@/lib/validation/catalog";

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

  const parsed = updateCourseSchema.safeParse(body.value);
  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const data = parsed.data;

  const target = await prisma.course.findUnique({
    where: { id },
    select: { id: true, kode: true, nama: true },
  });

  if (!target) {
    return jsonError("Mata kuliah tidak ditemukan.", 404);
  }

  const duplicate = await prisma.course.findFirst({
    where: { kode: data.kode, id: { not: id } },
    select: { id: true },
  });

  if (duplicate) {
    return jsonError("Kode mata kuliah sudah digunakan.", 409);
  }

  try {
    await prisma.course.update({
      where: { id },
      data,
    });

    await recordAuditEvent({
      action: "COURSE_UPDATE",
      actor: auth.user,
      entityType: "course",
      entityId: id,
      metadata: {
        kode: data.kode,
        nama: data.nama,
        sks: data.sks,
        semester: data.semester,
        prodi: data.prodi,
        previousKode: target.kode,
        previousNama: target.nama,
      },
      request,
    });

    return jsonOk({ id });
  } catch (error) {
    if (prismaErrorCode(error) === "P2002") {
      return jsonError("Kode mata kuliah sudah digunakan.", 409);
    }

    console.error("Gagal memperbarui mata kuliah:", error);
    return jsonError("Gagal memperbarui mata kuliah.", 500);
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

  const target = await prisma.course.findUnique({
    where: { id },
    select: {
      id: true,
      kode: true,
      nama: true,
      _count: { select: { classes: true } },
    },
  });

  if (!target) {
    return jsonError("Mata kuliah tidak ditemukan.", 404);
  }

  if (target._count.classes > 0) {
    return jsonError(
      `Mata kuliah ${target.kode} masih memiliki ${target._count.classes} kelas. Hapus atau pindahkan kelas tersebut terlebih dahulu.`,
      409,
    );
  }

  await prisma.course.delete({ where: { id } });

  await recordAuditEvent({
    action: "COURSE_DELETE",
    actor: auth.user,
    entityType: "course",
    entityId: id,
    metadata: {
      kode: target.kode,
      nama: target.nama,
    },
    request,
  });

  return jsonOk({ id, deleted: true });
}
