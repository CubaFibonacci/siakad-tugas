import { recordAuditEvent } from "@/lib/audit/log";
import { requireApiRole } from "@/lib/auth/api";
import { prisma } from "@/lib/prisma";
import {
  readJsonBody,
  rejectCrossOrigin,
  validationError,
} from "@/lib/api/request";
import { jsonError, jsonOk } from "@/lib/api/response";
import { getBehaviorForLecturer } from "@/lib/data/academic";
import { createBehaviorSchema } from "@/lib/validation/academic";

export async function GET() {
  const auth = await requireApiRole("DOSEN");
  if (!auth.ok) {
    return auth.response;
  }

  if (!auth.user.lecturerId) {
    return jsonError("Profil dosen tidak ditemukan.", 403);
  }

  return jsonOk(await getBehaviorForLecturer(auth.user.lecturerId));
}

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

  const parsed = createBehaviorSchema.safeParse(body.value);
  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const data = parsed.data;

  const enrollment = await prisma.enrollment.findFirst({
    where: {
      studentId: data.studentId,
      classSection: { lecturerId: auth.user.lecturerId },
    },
    select: { student: { select: { id: true } } },
  });

  if (!enrollment) {
    // Data lama bisa belum memiliki kelas/enrollment. Bila dosen belum punya
    // kelas sama sekali, izinkan mahasiswa yang sudah punya riwayat nilai atau
    // catatan dengan dosen ini. Mahasiswa dosen lain tetap ditolak.
    const classCount = await prisma.classSection.count({
      where: { lecturerId: auth.user.lecturerId },
    });

    const legacyStudent =
      classCount === 0
        ? await prisma.student.findFirst({
            where: {
              id: data.studentId,
              OR: [
                { grades: { some: { lecturerId: auth.user.lecturerId } } },
                {
                  behaviorLogs: {
                    some: { lecturerId: auth.user.lecturerId },
                  },
                },
              ],
            },
            select: { id: true },
          })
        : null;

    if (!legacyStudent) {
      return jsonError(
        "Anda hanya dapat mencatat perilaku mahasiswa pada kelas yang Anda ampu.",
        403,
      );
    }
  }

  const log = await prisma.behaviorLog.create({
    data: {
      studentId: data.studentId,
      lecturerId: auth.user.lecturerId,
      tanggal: data.tanggal,
      kategori: data.kategori,
      deskripsi: data.deskripsi,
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
    action: "BEHAVIOR_CREATE",
    actor: auth.user,
    entityType: "behavior",
    entityId: log.id,
    metadata: {
      studentId: log.studentId,
      kategori: log.kategori,
    },
    request,
  });

  return jsonOk(
    {
      ...log,
      tanggal: log.tanggal.toISOString(),
    },
    201,
  );
}
