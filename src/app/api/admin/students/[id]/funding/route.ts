import { recordAuditEvent } from "@/lib/audit/log";
import { requireApiRole } from "@/lib/auth/api";
import { prisma } from "@/lib/prisma";
import {
  readJsonBody,
  rejectCrossOrigin,
  validationError,
} from "@/lib/api/request";
import { jsonError, jsonOk } from "@/lib/api/response";
import { updateStudentFundingSchema } from "@/lib/validation/admin";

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

  const parsed = updateStudentFundingSchema.safeParse(body.value);
  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const student = await prisma.student.findUnique({
    where: { id },
    select: { id: true, nama: true, nim: true, fundingType: true },
  });

  if (!student) {
    return jsonError("Mahasiswa tidak ditemukan.", 404);
  }

  await prisma.student.update({
    where: { id },
    data: { fundingType: parsed.data.fundingType },
  });

  await recordAuditEvent({
    action: "STUDENT_FUNDING_UPDATE",
    actor: auth.user,
    entityType: "student",
    entityId: id,
    metadata: {
      nim: student.nim,
      nama: student.nama,
      previousFundingType: student.fundingType,
      fundingType: parsed.data.fundingType,
    },
    request,
  });

  return jsonOk({ id, fundingType: parsed.data.fundingType });
}
