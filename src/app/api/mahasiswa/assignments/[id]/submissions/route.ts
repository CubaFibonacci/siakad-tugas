import { recordAuditEvent } from "@/lib/audit/log";
import { requireApiRole } from "@/lib/auth/api";
import { prisma } from "@/lib/prisma";
import { rejectCrossOrigin } from "@/lib/api/request";
import { jsonError, jsonOk } from "@/lib/api/response";
import {
  revalidateDosenData,
  revalidateMahasiswaData,
  revalidateOrtuData,
} from "@/lib/revalidate";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const originError = rejectCrossOrigin(request);
  if (originError) {
    return originError;
  }

  const auth = await requireApiRole("MAHASISWA");
  if (!auth.ok) {
    return auth.response;
  }

  if (!auth.user.studentId) {
    return jsonError("Profil mahasiswa tidak ditemukan.", 403);
  }

  const { id } = await params;

  const assignment = await prisma.assignment.findFirst({
    where: {
      id,
      classSection: {
        enrollments: { some: { studentId: auth.user.studentId } },
      },
    },
    select: {
      id: true,
      judul: true,
      classId: true,
      deadline: true,
    },
  });

  if (!assignment) {
    return jsonError(
      "Tugas tidak ditemukan atau Anda tidak terdaftar pada kelasnya.",
      404,
    );
  }

  const submittedAt = new Date();

  const submission = await prisma.submission.upsert({
    where: {
      assignmentId_studentId: {
        assignmentId: assignment.id,
        studentId: auth.user.studentId,
      },
    },
    update: { submittedAt },
    create: {
      assignmentId: assignment.id,
      studentId: auth.user.studentId,
      submittedAt,
    },
    select: { id: true, submittedAt: true },
  });

  await recordAuditEvent({
    action: "ASSIGNMENT_SUBMIT",
    actor: auth.user,
    entityType: "submission",
    entityId: submission.id,
    metadata: {
      assignmentId: assignment.id,
      classId: assignment.classId,
      judul: assignment.judul,
      late: submittedAt.getTime() > assignment.deadline.getTime(),
    },
    request,
  });

  revalidateDosenData();
  revalidateMahasiswaData();
  revalidateOrtuData();

  return jsonOk(
    {
      assignmentId: assignment.id,
      submissionId: submission.id,
      submittedAt: submission.submittedAt?.toISOString() ?? submittedAt.toISOString(),
      late: submittedAt.getTime() > assignment.deadline.getTime(),
    },
    201,
  );
}
