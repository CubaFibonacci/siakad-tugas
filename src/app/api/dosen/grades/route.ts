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

  let academic: {
    classId: string | null;
    courseId: string | null;
    mataKuliah: string;
    semester: number;
    sks: number;
  };

  if (data.classId) {
    // ANTI-IDOR: kelas harus benar-benar diampu dosen dari sesi, dan
    // mahasiswa harus terdaftar pada kelas tersebut.
    const classSection = await prisma.classSection.findFirst({
      where: { id: data.classId, lecturerId: auth.user.lecturerId },
      select: {
        id: true,
        courseId: true,
        course: { select: { nama: true, semester: true, sks: true } },
        enrollments: {
          where: { studentId: data.studentId },
          select: { id: true },
        },
      },
    });

    if (!classSection) {
      return jsonError(
        "Kelas tidak ditemukan atau bukan kelas yang Anda ampu.",
        404,
      );
    }

    if (classSection.enrollments.length === 0) {
      return jsonError(
        "Mahasiswa tidak terdaftar pada kelas yang dipilih.",
        400,
      );
    }

    academic = {
      classId: classSection.id,
      courseId: classSection.courseId,
      mataKuliah: classSection.course.nama,
      semester: classSection.course.semester,
      sks: classSection.course.sks,
    };
  } else {
    // Jalur kompatibilitas endpoint lama: tetap wajib memiliki kelas
    // yang diampu, tetapi nama mata kuliah dikirim eksplisit.
    const enrollment = await prisma.enrollment.findFirst({
      where: {
        studentId: data.studentId,
        classSection: { lecturerId: auth.user.lecturerId },
      },
      select: { id: true },
    });

    if (!enrollment) {
      return jsonError(
        "Anda tidak mengampu mahasiswa ini pada kelas mana pun.",
        403,
      );
    }

    academic = {
      classId: null,
      courseId: null,
      mataKuliah: data.mataKuliah,
      semester: data.semester,
      sks: 3,
    };
  }

  try {
    const grade = await prisma.grade.create({
      data: {
        studentId: data.studentId,
        lecturerId: auth.user.lecturerId,
        classId: academic.classId,
        courseId: academic.courseId,
        mataKuliah: academic.mataKuliah,
        sks: academic.sks,
        nilaiAngka: data.nilaiAngka,
        nilaiHuruf: toGradeLetter(data.nilaiAngka),
        semester: academic.semester,
      },
      select: {
        id: true,
        studentId: true,
        classId: true,
        courseId: true,
        mataKuliah: true,
        sks: true,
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
