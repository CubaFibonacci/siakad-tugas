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
import { getParentLinkData } from "@/lib/data/admin";
import { revalidateDashboardData } from "@/lib/revalidate";
import { parentLinkSchema } from "@/lib/validation/admin";

export async function GET() {
  const auth = await requireApiRole("ADMIN");
  if (!auth.ok) {
    return auth.response;
  }

  return jsonOk(await getParentLinkData());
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

  const parsed = parentLinkSchema.safeParse(body.value);
  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const { parentId, studentId, parentName, studentName, confirmRelation } =
    parsed.data;

  const [parent, student] = await Promise.all([
    prisma.parent.findUnique({
      where: { id: parentId },
      select: {
        id: true,
        nama: true,
        user: { select: { role: true, isActive: true } },
      },
    }),
    prisma.student.findUnique({
      where: { id: studentId },
      select: {
        id: true,
        nama: true,
        user: { select: { role: true, isActive: true } },
      },
    }),
  ]);

  if (!parent) {
    return jsonError("Orang tua tidak ditemukan.", 404);
  }
  if (!student) {
    return jsonError("Mahasiswa tidak ditemukan.", 404);
  }

  if (parent.user.role !== "ORTU" || student.user.role !== "MAHASISWA") {
    return jsonError(
      "Relasi tidak valid: akun orang tua dan mahasiswa tidak sesuai perannya.",
      400,
    );
  }

  if (!parent.user.isActive || !student.user.isActive) {
    return jsonError(
      "Relasi tidak dapat dibuat karena salah satu akun sedang nonaktif.",
      409,
    );
  }

  if (confirmRelation === false) {
    return jsonError(
      "Konfirmasi relasi orang tua dan mahasiswa wajib dicentang.",
      400,
    );
  }

  const normalizeName = (value: string) =>
    value.trim().toLowerCase().replace(/\s+/g, " ");

  if (
    parentName &&
    normalizeName(parentName) !== normalizeName(parent.nama)
  ) {
    return jsonError(
      "Nama orang tua tidak cocok dengan data yang dipilih. Muat ulang halaman lalu coba lagi.",
      409,
    );
  }

  if (
    studentName &&
    normalizeName(studentName) !== normalizeName(student.nama)
  ) {
    return jsonError(
      "Nama mahasiswa tidak cocok dengan data yang dipilih. Muat ulang halaman lalu coba lagi.",
      409,
    );
  }

  try {
    await prisma.parentStudent.create({
      data: { parentId, studentId },
    });

    await recordAuditEvent({
      action: "PARENT_LINK_CREATE",
      actor: auth.user,
      entityType: "parent_link",
      entityId: `${parentId}:${studentId}`,
      metadata: { parentId, studentId },
      request,
    });

    revalidateDashboardData();

    return jsonOk({ parentId, studentId }, 201);
  } catch (error) {
    if (prismaErrorCode(error) === "P2002") {
      return jsonError("Tautan orang tua dan mahasiswa ini sudah ada.", 409);
    }

    console.error("Gagal membuat tautan anak:", error);
    return jsonError("Gagal membuat tautan anak.", 500);
  }
}
