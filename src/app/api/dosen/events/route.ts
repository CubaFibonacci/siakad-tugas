import { recordAuditEvent } from "@/lib/audit/log";
import { requireApiRole } from "@/lib/auth/api";
import { prisma } from "@/lib/prisma";
import {
  readJsonBody,
  rejectCrossOrigin,
  validationError,
} from "@/lib/api/request";
import { jsonError, jsonOk } from "@/lib/api/response";
import { getAcademicEventsForLecturer } from "@/lib/data/admin";
import { revalidateDashboardData } from "@/lib/revalidate";
import { createAcademicEventSchema } from "@/lib/validation/events";

export async function GET() {
  const auth = await requireApiRole("DOSEN");
  if (!auth.ok) {
    return auth.response;
  }

  if (!auth.user.lecturerId) {
    return jsonError("Profil dosen tidak ditemukan.", 403);
  }

  return jsonOk(await getAcademicEventsForLecturer(auth.user.lecturerId));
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

  const parsed = createAcademicEventSchema.safeParse(body.value);
  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const data = parsed.data;
  const event = await prisma.academicEvent.create({
    data: {
      lecturerId: auth.user.lecturerId,
      judul: data.judul,
      deskripsi: data.deskripsi ?? null,
      tipe: data.tipe,
      mulai: data.mulai,
      selesai: data.selesai ?? null,
      lokasi: data.lokasi ?? null,
    },
    select: { id: true },
  });

  await recordAuditEvent({
    action: "ACADEMIC_EVENT_CREATE",
    actor: auth.user,
    entityType: "academic_event",
    entityId: event.id,
    metadata: {
      scope: "LECTURER",
      lecturerId: auth.user.lecturerId,
      judul: data.judul,
      tipe: data.tipe,
      mulai: data.mulai.toISOString(),
    },
    request,
  });

  revalidateDashboardData();

  return jsonOk({ id: event.id }, 201);
}
