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
import { getCourseCatalogForAdmin } from "@/lib/data/catalog";
import { revalidateDashboardData } from "@/lib/revalidate";
import { createCourseSchema } from "@/lib/validation/catalog";

export async function GET() {
  const auth = await requireApiRole("ADMIN");
  if (!auth.ok) {
    return auth.response;
  }

  return jsonOk(await getCourseCatalogForAdmin());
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

  const parsed = createCourseSchema.safeParse(body.value);
  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const data = parsed.data;

  try {
    const duplicate = await prisma.course.findUnique({
      where: { kode: data.kode },
      select: { id: true },
    });

    if (duplicate) {
      return jsonError("Kode mata kuliah sudah digunakan.", 409);
    }

    const course = await prisma.course.create({
      data,
      select: { id: true },
    });

    await recordAuditEvent({
      action: "COURSE_CREATE",
      actor: auth.user,
      entityType: "course",
      entityId: course.id,
      metadata: {
        kode: data.kode,
        nama: data.nama,
        sks: data.sks,
        semester: data.semester,
        prodi: data.prodi,
      },
      request,
    });

    revalidateDashboardData();

    return jsonOk({ id: course.id }, 201);
  } catch (error) {
    if (prismaErrorCode(error) === "P2002") {
      return jsonError("Kode mata kuliah sudah digunakan.", 409);
    }

    console.error("Gagal membuat mata kuliah:", error);
    return jsonError("Gagal membuat mata kuliah.", 500);
  }
}
