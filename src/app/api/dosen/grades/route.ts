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
import { getGradesForLecturer } from "@/lib/data/academic";
import { createGradeSchema } from "@/lib/validation/academic";

export async function GET() {
  const auth = await requireApiRole("DOSEN");
  if (!auth.ok) {
    return auth.response;
  }

  if (!auth.user.lecturerId) {
    return jsonError("Profil dosen tidak ditemukan.", 403);
  }

  return jsonOk(await getGradesForLecturer(auth.user.lecturerId));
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

  const parsed = createGradeSchema.safeParse(body.value);
  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const data = parsed.data;

  const student = await prisma.student.findUnique({
    where: { id: data.studentId },
    select: { id: true },
  });

  if (!student) {
    return jsonError("Mahasiswa tidak ditemukan.", 404);
  }

  try {
    const grade = await prisma.grade.create({
      data: {
        studentId: data.studentId,
        lecturerId: auth.user.lecturerId,
        mataKuliah: data.mataKuliah,
        nilaiAngka: data.nilaiAngka,
        nilaiHuruf: toGradeLetter(data.nilaiAngka),
        semester: data.semester,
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
      action: "GRADE_CREATE",
      actor: auth.user,
      entityType: "grade",
      entityId: grade.id,
      metadata: {
        studentId: grade.studentId,
        mataKuliah: grade.mataKuliah,
        semester: grade.semester,
      },
      request,
    });

    return jsonOk(grade, 201);
  } catch (error) {
    if (prismaErrorCode(error) === "P2002") {
      return jsonError(
        "Nilai untuk mahasiswa, mata kuliah, dan semester ini sudah ada. Edit nilai tersebut.",
        409,
      );
    }

    console.error("Gagal menyimpan nilai:", error);
    return jsonError("Gagal menyimpan nilai.", 500);
  }
}
