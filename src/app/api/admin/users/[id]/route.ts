import bcrypt from "bcryptjs";

import { recordAuditEvent } from "@/lib/audit/log";
import { requireApiRole } from "@/lib/auth/api";
import { prisma } from "@/lib/prisma";
import {
  prismaErrorCode,
  uniqueConstraintMessage,
} from "@/lib/api/prisma-errors";
import {
  readJsonBody,
  rejectCrossOrigin,
  validationError,
} from "@/lib/api/request";
import { jsonError, jsonOk } from "@/lib/api/response";
import { updateUserSchema } from "@/lib/validation/admin";

const BCRYPT_ROUNDS = 12;

const PROFILE_FIELDS = [
  "nama",
  "nidn",
  "nim",
  "nik",
  "prodi",
  "semester",
  "noHp",
] as const;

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

  const parsed = updateUserSchema.safeParse(body.value);
  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const data = parsed.data;

  const target = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      role: true,
      isActive: true,
      student: { select: { id: true } },
      lecturer: { select: { id: true } },
      parent: { select: { id: true } },
    },
  });

  if (!target) {
    return jsonError("Pengguna tidak ditemukan.", 404);
  }

  if (id === auth.user.id && data.isActive === false) {
    return jsonError("Tidak dapat menonaktifkan akun sendiri.", 400);
  }

  if (target.role === "ADMIN" && data.isActive === false) {
    const otherActiveAdmins = await prisma.user.count({
      where: { role: "ADMIN", isActive: true, id: { not: id } },
    });

    if (otherActiveAdmins === 0) {
      return jsonError("Minimal satu admin aktif harus tersedia.", 409);
    }
  }

  if (
    target.role === "ADMIN" &&
    PROFILE_FIELDS.some((field) => data[field] !== undefined)
  ) {
    return jsonError("Akun admin tidak memiliki profil tambahan.", 400);
  }

  const roleProfileFields: Record<string, readonly string[]> = {
    ADMIN: [],
    DOSEN: ["nama", "nidn"],
    MAHASISWA: ["nama", "nim", "nik", "prodi", "semester"],
    ORTU: ["nama", "noHp"],
  };

  const invalidProfileField = PROFILE_FIELDS.find(
    (field) =>
      data[field] !== undefined &&
      !roleProfileFields[target.role]?.includes(field),
  );

  if (invalidProfileField) {
    return jsonError(
      `Field "${invalidProfileField}" tidak berlaku untuk role ${target.role}.`,
      400,
    );
  }

  if (
    target.role === "DOSEN" &&
    !target.lecturer &&
    (data.nama !== undefined || data.nidn !== undefined)
  ) {
    return jsonError("Profil dosen tidak ditemukan.", 409);
  }

  if (
    target.role === "MAHASISWA" &&
    !target.student &&
    (data.nama !== undefined ||
      data.nim !== undefined ||
      data.nik !== undefined ||
      data.prodi !== undefined ||
      data.semester !== undefined)
  ) {
    return jsonError("Profil mahasiswa tidak ditemukan.", 409);
  }

  if (
    target.role === "ORTU" &&
    !target.parent &&
    (data.nama !== undefined || data.noHp !== undefined)
  ) {
    return jsonError("Profil orang tua tidak ditemukan.", 409);
  }

  const passwordHash = data.password
    ? await bcrypt.hash(data.password, BCRYPT_ROUNDS)
    : undefined;

  const shouldRevokeSessions =
    Boolean(passwordHash) || data.isActive === false || data.email !== undefined;
  const keepCurrentSessionId =
    id === auth.user.id ? auth.user.sessionId : undefined;
  let revokedSessionCount = 0;

  try {
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id },
        data: {
          ...(data.email !== undefined ? { email: data.email } : {}),
          ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
          ...(passwordHash ? { passwordHash } : {}),
        },
      });

      if (shouldRevokeSessions) {
        const revoked = await tx.userSession.updateMany({
          where: {
            userId: id,
            revokedAt: null,
            ...(keepCurrentSessionId
              ? { id: { not: keepCurrentSessionId } }
              : {}),
          },
          data: { revokedAt: new Date() },
        });
        revokedSessionCount = revoked.count;
      }

      switch (target.role) {
        case "DOSEN": {
          const profileData: { nama?: string; nidn?: string } = {};
          if (data.nama !== undefined) profileData.nama = data.nama;
          if (data.nidn !== undefined) profileData.nidn = data.nidn;

          if (Object.keys(profileData).length > 0) {
            await tx.lecturer.update({
              where: { userId: id },
              data: profileData,
            });
          }
          break;
        }
        case "MAHASISWA": {
          const profileData: {
            nama?: string;
            nim?: string;
            nik?: string;
            prodi?: string;
            semester?: number;
          } = {};
          if (data.nama !== undefined) profileData.nama = data.nama;
          if (data.nim !== undefined) profileData.nim = data.nim;
          if (data.nik !== undefined) profileData.nik = data.nik;
          if (data.prodi !== undefined) profileData.prodi = data.prodi;
          if (data.semester !== undefined) {
            profileData.semester = data.semester;
          }

          if (Object.keys(profileData).length > 0) {
            await tx.student.update({
              where: { userId: id },
              data: profileData,
            });
          }
          break;
        }
        case "ORTU": {
          const profileData: { nama?: string; noHp?: string } = {};
          if (data.nama !== undefined) profileData.nama = data.nama;
          if (data.noHp !== undefined) profileData.noHp = data.noHp;

          if (Object.keys(profileData).length > 0) {
            await tx.parent.update({
              where: { userId: id },
              data: profileData,
            });
          }
          break;
        }
        case "ADMIN":
          break;
      }
    });

    await recordAuditEvent({
      action: "USER_UPDATE",
      actor: auth.user,
      entityType: "user",
      entityId: id,
      metadata: {
        role: target.role,
        changedFields: Object.keys(data)
          .filter((field) => field !== "password")
          .sort()
          .join(",") || "password",
        passwordChanged: Boolean(passwordHash),
        sessionsRevoked: revokedSessionCount,
      },
      request,
    });

    return jsonOk({
      id,
      email: data.email ?? target.email,
      role: target.role,
      isActive: data.isActive ?? target.isActive,
    });
  } catch (error) {
    if (prismaErrorCode(error) === "P2002") {
      return jsonError(uniqueConstraintMessage(error), 409);
    }

    console.error("Gagal memperbarui pengguna:", error);
    return jsonError("Gagal memperbarui pengguna.", 500);
  }
}

export async function DELETE(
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

  if (id === auth.user.id) {
    return jsonError("Tidak dapat menghapus akun sendiri.", 400);
  }

  const target = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      role: true,
      isActive: true,
      student: {
        select: {
          _count: { select: { grades: true, behaviorLogs: true } },
        },
      },
      lecturer: {
        select: {
          _count: { select: { grades: true, behaviorLogs: true } },
        },
      },
      parent: {
        select: { _count: { select: { children: true } } },
      },
    },
  });

  if (!target) {
    return jsonError("Pengguna tidak ditemukan.", 404);
  }

  if (target.role === "ADMIN" && target.isActive) {
    const otherActiveAdmins = await prisma.user.count({
      where: { role: "ADMIN", isActive: true, id: { not: id } },
    });

    if (otherActiveAdmins === 0) {
      return jsonError("Minimal satu admin aktif harus tersedia.", 409);
    }
  }

  if (
    target.student &&
    (target.student._count.grades > 0 ||
      target.student._count.behaviorLogs > 0)
  ) {
    return jsonError(
      "Mahasiswa memiliki data akademik. Nonaktifkan akun alih-alih menghapus.",
      409,
    );
  }

  if (
    target.lecturer &&
    (target.lecturer._count.grades > 0 ||
      target.lecturer._count.behaviorLogs > 0)
  ) {
    return jsonError(
      "Dosen memiliki data akademik. Nonaktifkan akun alih-alih menghapus.",
      409,
    );
  }

  if (target.parent && target.parent._count.children > 0) {
    return jsonError(
      "Hapus tautan anak terlebih dahulu sebelum menghapus akun orang tua.",
      409,
    );
  }

  try {
    await prisma.user.delete({ where: { id } });

    await recordAuditEvent({
      action: "USER_DELETE",
      actor: auth.user,
      entityType: "user",
      entityId: id,
      metadata: { role: target.role, email: target.email },
      request,
    });

    return jsonOk({ id, deleted: true });
  } catch (error) {
    if (prismaErrorCode(error) === "P2003") {
      return jsonError(
        "Pengguna masih memiliki data terkait. Nonaktifkan akun sebagai gantinya.",
        409,
      );
    }

    console.error("Gagal menghapus pengguna:", error);
    return jsonError("Gagal menghapus pengguna.", 500);
  }
}
