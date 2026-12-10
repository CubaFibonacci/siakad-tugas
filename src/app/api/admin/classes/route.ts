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
import {
  findClassScheduleConflict,
  getClassCatalogForAdmin,
} from "@/lib/data/catalog";
import { revalidateDashboardData } from "@/lib/revalidate";
import { createClassSchema } from "@/lib/validation/catalog";

export async function GET() {
  const auth = await requireApiRole("ADMIN");
  if (!auth.ok) {
    return auth.response;
  }

  return jsonOk(await getClassCatalogForAdmin());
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

  const parsed = createClassSchema.safeParse(body.value);
  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const data = parsed.data;

  const [course, lecturer] = await Promise.all([
    prisma.course.findUnique({
      where: { id: data.courseId },
      select: { id: true, kode: true, nama: true },
    }),
    prisma.lecturer.findUnique({
      where: { id: data.lecturerId },
      select: { id: true, nama: true },
    }),
  ]);

  if (!course) {
    return jsonError("Mata kuliah tidak ditemukan.", 404);
  }

  if (!lecturer) {
    return jsonError("Dosen pengampu tidak ditemukan.", 404);
  }

  if (data.studentIds.length > 0) {
    const students = await prisma.student.findMany({
      where: { id: { in: data.studentIds } },
      select: { id: true },
    });

    if (students.length !== data.studentIds.length) {
      return jsonError(
        "Beberapa mahasiswa yang dipilih tidak ditemukan.",
        400,
      );
    }
  }

  const conflict = await findClassScheduleConflict({
    lecturerId: data.lecturerId,
    schedules: data.schedules,
  });

  if (conflict) {
    return jsonError(conflict, 409);
  }

  try {
    const classSection = await prisma.classSection.create({
      data: {
        courseId: data.courseId,
        lecturerId: data.lecturerId,
        nama: data.nama,
        ruang: data.schedules[0]?.ruang ?? null,
        schedules: {
          create: data.schedules.map((schedule) => ({
            hari: schedule.hari,
            mulai: schedule.mulai,
            selesai: schedule.selesai,
            ruang: schedule.ruang,
          })),
        },
        ...(data.studentIds.length > 0
          ? {
              enrollments: {
                create: data.studentIds.map((studentId) => ({
                  studentId,
                })),
              },
            }
          : {}),
      },
      select: { id: true },
    });

    await recordAuditEvent({
      action: "CLASS_CREATE",
      actor: auth.user,
      entityType: "class_section",
      entityId: classSection.id,
      metadata: {
        courseKode: course.kode,
        courseNama: course.nama,
        className: data.nama,
        lecturerNama: lecturer.nama,
        studentCount: data.studentIds.length,
        scheduleCount: data.schedules.length,
      },
      request,
    });

    revalidateDashboardData();

    return jsonOk({ id: classSection.id }, 201);
  } catch (error) {
    if (prismaErrorCode(error) === "P2002") {
      return jsonError(
        "Nama kelas sudah digunakan untuk mata kuliah ini.",
        409,
      );
    }

    console.error("Gagal membuat kelas:", error);
    return jsonError("Gagal membuat kelas.", 500);
  }
}
