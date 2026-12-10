import { recordAuditEvent } from "@/lib/audit/log";
import { requireApiRole } from "@/lib/auth/api";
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
import { jakartaDayStart } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import {
  revalidateDosenData,
  revalidateMahasiswaData,
  revalidateOrtuData,
} from "@/lib/revalidate";
import { saveAttendanceSchema } from "@/lib/validation/attendance";

const ATTENDANCE_TX_TIMEOUT_MS = 20_000;
const ATTENDANCE_TX_MAX_WAIT_MS = 10_000;

const TRANSIENT_PRISMA_CODES = [
  "P1001",
  "P1002",
  "P1008",
  "P1017",
  "P2024",
  "P2028",
] as const;

type SaveFailure = {
  code: string | null;
  message: string;
  status: number;
};

function saveFailure(error: unknown): SaveFailure {
  const code = prismaErrorCode(error);
  const fields = code === "P2002" ? uniqueConstraintFields(error) : [];

  if (fields.includes("tanggal")) {
    return {
      code,
      status: 409,
      message:
        "Tanggal ini sudah dipakai pertemuan lain pada kelas ini. Pilih tanggal berbeda atau perbarui pertemuan tersebut.",
    };
  }

  if (fields.includes("pertemuan")) {
    return {
      code,
      status: 409,
      message:
        "Sebagian absensi pertemuan ini sudah tersimpan. Muat ulang halaman lalu coba lagi.",
    };
  }

  if (code === "P2002") {
    return {
      code,
      status: 409,
      message:
        "Data absensi berbenturan dengan data yang tersimpan. Muat ulang halaman lalu coba lagi.",
    };
  }

  if (
    code !== null &&
    (TRANSIENT_PRISMA_CODES as readonly string[]).includes(code)
  ) {
    return {
      code,
      status: 503,
      message:
        "Penyimpanan absensi melebihi batas waktu server. Coba lagi sebentar lagi.",
    };
  }

  return {
    code,
    status: 500,
    message: "Gagal menyimpan absensi. Silakan coba lagi.",
  };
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

  const parsed = saveAttendanceSchema.safeParse(body.value);
  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const { classId, pertemuan, entries } = parsed.data;

  const tanggal = jakartaDayStart(parsed.data.tanggal);

  const classSection = await prisma.classSection.findFirst({
    where: { id: classId, lecturerId: auth.user.lecturerId },
    select: {
      id: true,
      enrollments: { select: { studentId: true } },
    },
  });

  if (!classSection) {
    return jsonError(
      "Kelas tidak ditemukan atau bukan kelas yang Anda ampu.",
      404,
    );
  }

  const enrolledStudentIds = new Set(
    classSection.enrollments.map((enrollment) => enrollment.studentId),
  );
  const notEnrolled = entries.find(
    (entry) => !enrolledStudentIds.has(entry.studentId),
  );

  if (notEnrolled) {
    return jsonError(
      "Ada mahasiswa yang tidak terdaftar pada kelas ini. Muat ulang halaman lalu coba lagi.",
      400,
    );
  }

  const studentIds = entries.map((entry) => entry.studentId);

  try {
    await prisma.$transaction(
      async (tx) => {
        await tx.attendance.deleteMany({
          where: {
            classId,
            studentId: { in: studentIds },
            pertemuan: null,
            tanggal,
          },
        });

        await tx.attendance.deleteMany({
          where: { classId, pertemuan, studentId: { in: studentIds } },
        });

        await tx.attendance.createMany({
          data: entries.map((entry) => ({
            classId,
            studentId: entry.studentId,
            pertemuan,
            tanggal,
            status: entry.status,
            catatan: entry.catatan?.trim() || null,
          })),
        });
      },
      { timeout: ATTENDANCE_TX_TIMEOUT_MS, maxWait: ATTENDANCE_TX_MAX_WAIT_MS },
    );
  } catch (error) {
    const failure = saveFailure(error);

    console.error("Gagal menyimpan absensi:", error);

    return jsonError(failure.message, failure.status);
  }

  await recordAuditEvent({
    action: "ATTENDANCE_SAVE",
    actor: auth.user,
    entityType: "attendance",
    entityId: `${classId}:${pertemuan}`,
    metadata: {
      classId,
      pertemuan,
      tanggal: tanggal.toISOString(),
      studentCount: entries.length,
    },
    request,
  });

  revalidateDosenData();
  revalidateMahasiswaData();
  revalidateOrtuData();

  return jsonOk({ classId, pertemuan, saved: entries.length });
}
