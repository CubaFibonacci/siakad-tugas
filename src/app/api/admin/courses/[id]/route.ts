import { recordAuditEvent } from "@/lib/audit/log";
import { requireApiRole } from "@/lib/auth/api";
import { prisma } from "@/lib/prisma";
import {
  prismaErrorCode,
  uniqueConstraintFields,
} from "@/lib/api/prisma-errors";
import {
  readJsonBody,
  rejectCrossOrigin,
  validationError,
} from "@/lib/api/request";
import { jsonError, jsonOk } from "@/lib/api/response";
import { revalidateDashboardData } from "@/lib/revalidate";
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
    select: { id: true, kode: true, nama: true, semester: true },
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

  const syncGrades =
    target.nama !== data.nama || target.semester !== data.semester;

  if (syncGrades) {
    const gradesToSync = await prisma.grade.findMany({
      where: { courseId: id },
      select: { studentId: true },
    });

    if (gradesToSync.length > 0) {
      const studentIds = [
        ...new Set(gradesToSync.map((grade) => grade.studentId)),
      ];
      const hasDuplicateStudent = studentIds.length !== gradesToSync.length;

      const conflictingGrade = hasDuplicateStudent
        ? null
        : await prisma.grade.findFirst({
            where: {
              studentId: { in: studentIds },
              mataKuliah: data.nama,
              semester: data.semester,
              OR: [{ courseId: null }, { courseId: { not: id } }],
            },
            select: { studentId: true },
          });

      if (hasDuplicateStudent || conflictingGrade) {
        return jsonError(
          "Nama/semester baru bertabrakan dengan nilai mahasiswa yang sudah tercatat pada mata kuliah ini. Rapikan nilai tersebut terlebih dahulu.",
          409,
        );
      }
    }
  }

  try {
    const { syncedGrades } = await prisma.$transaction(async (tx) => {
      await tx.course.update({
        where: { id },
        data,
      });

      if (!syncGrades) {
        return { syncedGrades: 0 };
      }

      const synced = await tx.grade.updateMany({
        where: {
          courseId: id,
          OR: [
            { mataKuliah: { not: data.nama } },
            { semester: { not: data.semester } },
          ],
        },
        data: { mataKuliah: data.nama, semester: data.semester },
      });

      return { syncedGrades: synced.count };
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
        previousSemester: target.semester,
        syncedGrades,
      },
      request,
    });

    revalidateDashboardData();

    return jsonOk({ id, syncedGrades });
  } catch (error) {
    if (prismaErrorCode(error) === "P2002") {
      const fields = uniqueConstraintFields(error);

      if (
        fields.some(
          (field) => field.includes("mataKuliah") || field.includes("semester"),
        )
      ) {
        return jsonError(
          "Perubahan mata kuliah membuat data nilai menjadi duplikat. Rapikan nilai mahasiswa terlebih dahulu.",
          409,
        );
      }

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

  revalidateDashboardData();

  return jsonOk({ id, deleted: true });
}
