import { recordAuditEvent } from "@/lib/audit/log";
import { requireApiRole } from "@/lib/auth/api";
import { prisma } from "@/lib/prisma";
import {
  readJsonBody,
  rejectCrossOrigin,
  validationError,
} from "@/lib/api/request";
import { jsonError, jsonOk } from "@/lib/api/response";
import { getAssignmentsForLecturer } from "@/lib/data/learning";
import { revalidateDosenData, revalidateMahasiswaData, revalidateOrtuData } from "@/lib/revalidate";
import { createAssignmentSchema } from "@/lib/validation/academic";

export async function GET() {
  const auth = await requireApiRole("DOSEN");
  if (!auth.ok) {
    return auth.response;
  }

  if (!auth.user.lecturerId) {
    return jsonError("Profil dosen tidak ditemukan.", 403);
  }

  return jsonOk(await getAssignmentsForLecturer(auth.user.lecturerId));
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

  const parsed = createAssignmentSchema.safeParse(body.value);
  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const data = parsed.data;

  const classSection = await prisma.classSection.findFirst({
    where: { id: data.classId, lecturerId: auth.user.lecturerId },
    select: {
      id: true,
      course: { select: { semester: true } },
      _count: { select: { enrollments: true } },
    },
  });

  if (!classSection) {
    return jsonError(
      "Kelas tidak ditemukan atau bukan kelas yang Anda ampu.",
      404,
    );
  }

  if (data.deadline.getTime() <= Date.now()) {
    return jsonError("Deadline tugas harus berada di masa mendatang.", 400);
  }

  const assignment = await prisma.assignment.create({
    data: {
      classId: classSection.id,
      judul: data.judul,
      deskripsi: data.deskripsi?.trim() || null,
      deadline: data.deadline,
    },
    select: {
      id: true,
      classId: true,
      judul: true,
      deskripsi: true,
      deadline: true,
      createdAt: true,
    },
  });

  await recordAuditEvent({
    action: "ASSIGNMENT_CREATE",
    actor: auth.user,
    entityType: "assignment",
    entityId: assignment.id,
    metadata: {
      classId: assignment.classId,
      judul: assignment.judul,
    },
    request,
  });

  revalidateDosenData();
  revalidateMahasiswaData();
  revalidateOrtuData();

  return jsonOk(
    {
      ...assignment,
      deadline: assignment.deadline.toISOString(),
      createdAt: assignment.createdAt.toISOString(),
      semester: classSection.course.semester,
      totalStudents: classSection._count.enrollments,
    },
    201,
  );
}
