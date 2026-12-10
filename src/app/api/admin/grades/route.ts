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
import { getAllGradesForAdmin } from "@/lib/data/academic";
import { revalidateDashboardData } from "@/lib/revalidate";
import { createAdminGradeSchema } from "@/lib/validation/academic";

export async function GET() {
  const auth = await requireApiRole("ADMIN");
  if (!auth.ok) {
    return auth.response;
  }

  return jsonOk(await getAllGradesForAdmin());
}

export async function POST(request: Request) {
  const originError = rejectCrossOrigin(request);
  if (originError) {
    return originError;
  }

  const auth = await requireApiRole("ADMIN");
  if (!auth.ok) {
    return auth.response;
  }

  const body = await readJsonBody(request);
  if (!body.ok) {
    return jsonError("Format permintaan tidak valid.", 400);
  }

  const parsed = createAdminGradeSchema.safeParse(body.value);
  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const data = parsed.data;

  const [student, lecturer] = await Promise.all([
    prisma.student.findUnique({
      where: { id: data.studentId },
      select: { id: true },
    }),
    prisma.lecturer.findUnique({
      where: { id: data.lecturerId },
      select: { id: true },
    }),
  ]);

  if (!student) {
    return jsonError("Mahasiswa tidak ditemukan.", 404);
  }
  if (!lecturer) {
    return jsonError("Dosen tidak ditemukan.", 404);
  }

  try {
    const grade = await prisma.grade.create({
      data: {
        studentId: data.studentId,
        lecturerId: data.lecturerId,
        mataKuliah: data.mataKuliah,
        nilaiAngka: data.nilaiAngka,
        nilaiHuruf: toGradeLetter(data.nilaiAngka),
        semester: data.semester,
      },
      select: { id: true },
    });

    await recordAuditEvent({
      action: "GRADE_CREATE",
      actor: auth.user,
      entityType: "grade",
      entityId: grade.id,
      metadata: {
        studentId: data.studentId,
        lecturerId: data.lecturerId,
        mataKuliah: data.mataKuliah,
        semester: data.semester,
      },
      request,
    });

    revalidateDashboardData();

    return jsonOk({ id: grade.id }, 201);
  } catch (error) {
    if (prismaErrorCode(error) === "P2002") {
      return jsonError(
        "Nilai untuk mahasiswa, mata kuliah, dan semester ini sudah ada. Edit nilai tersebut.",
        409,
      );
    }

    console.error("Gagal menyimpan nilai (admin):", error);
    return jsonError("Gagal menyimpan nilai.", 500);
  }
}
