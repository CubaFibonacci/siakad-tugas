import bcrypt from "bcryptjs";

import { recordAuditEvent } from "@/lib/audit/log";
import { requireApiRole } from "@/lib/auth/api";
import { settleScholarshipInvoices } from "@/lib/data/finance";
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
import type { AppRole } from "@/lib/auth/roles";
import { ROLE_LABELS } from "@/lib/auth/roles";
import { revalidateDashboardData } from "@/lib/revalidate";
import { updateUserSchema } from "@/lib/validation/admin";

const BCRYPT_ROUNDS = 12;

const PROFILE_FIELDS = [
  "nama",
  "identifierType",
  "identifierNumber",
  "employmentStatus",
  "nim",
  "nik",
  "prodi",
  "semester",
  "fundingType",
  "phone",
  "noHp",
] as const;

type ProfileField = (typeof PROFILE_FIELDS)[number];

const ROLE_PROFILE_FIELDS: Record<AppRole, readonly ProfileField[]> = {
  ADMIN: [],
  DOSEN: [
    "nama",
    "phone",
    "identifierType",
    "identifierNumber",
    "employmentStatus",
  ],
  MAHASISWA: [
    "nama",
    "nim",
    "nik",
    "prodi",
    "semester",
    "fundingType",
    "phone",
  ],
  ORTU: ["nama", "phone", "noHp"],
};

const REQUIRED_PROFILE_FIELDS: Record<AppRole, readonly ProfileField[]> = {
  ADMIN: [],
  DOSEN: ["nama"],
  MAHASISWA: ["nama", "nim", "nik", "prodi", "semester"],
  ORTU: ["nama", "noHp"],
};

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

  const { nidn, ...parsedData } = parsed.data;
  const data = {
    ...parsedData,
    ...(nidn !== undefined && parsedData.identifierNumber === undefined
      ? { identifierNumber: nidn }
      : {}),
  };

  const nextPhone = data.phone ?? data.noHp ?? undefined;

  const target = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      role: true,
      isActive: true,
      student: {
        select: {
          id: true,
          fundingType: true,
          _count: { select: { grades: true, behaviorLogs: true, parents: true } },
        },
      },
      lecturer: {
        select: {
          id: true,
          _count: { select: { grades: true, behaviorLogs: true } },
        },
      },
      parent: {
        select: {
          id: true,
          _count: { select: { children: true } },
        },
      },
    },
  });

  if (!target) {
    return jsonError("Pengguna tidak ditemukan.", 404);
  }

  if (id === auth.user.id && data.isActive === false) {
    return jsonError("Tidak dapat menonaktifkan akun sendiri.", 400);
  }

  const nextRole: AppRole = data.role ?? target.role;
  const roleChanged = nextRole !== target.role;

  if (roleChanged && id === auth.user.id) {
    return jsonError("Tidak dapat mengubah role akun sendiri.", 400);
  }

  if (roleChanged && data.confirmRoleChange !== true) {
    return jsonError(
      "Konfirmasi perubahan role diperlukan sebelum menyimpan.",
      400,
    );
  }

  if (
    target.role === "ADMIN" &&
    target.isActive &&
    (data.isActive === false || (roleChanged && nextRole !== "ADMIN"))
  ) {
    const otherActiveAdmins = await prisma.user.count({
      where: { role: "ADMIN", isActive: true, id: { not: id } },
    });

    if (otherActiveAdmins === 0) {
      return jsonError("Minimal satu admin aktif harus tersedia.", 409);
    }
  }

  if (data.parentIds !== undefined && nextRole !== "MAHASISWA") {
    return jsonError("Relasi orang tua hanya berlaku untuk mahasiswa.", 400);
  }

  if (data.studentIds !== undefined && nextRole !== "ORTU") {
    return jsonError("Relasi anak hanya berlaku untuk orang tua.", 400);
  }

  const invalidProfileField = PROFILE_FIELDS.find(
    (field) =>
      data[field] !== undefined &&
      !ROLE_PROFILE_FIELDS[nextRole].includes(field),
  );

  if (invalidProfileField) {
    return jsonError(
      `Field "${invalidProfileField}" tidak berlaku untuk role ${ROLE_LABELS[nextRole]}.`,
      400,
    );
  }

  if (roleChanged) {
    const missing = REQUIRED_PROFILE_FIELDS[nextRole].filter(
      (field) => data[field] === undefined,
    );

    if (missing.length > 0) {
      return jsonError(
        `Lengkapi profil ${ROLE_LABELS[nextRole]} terlebih dahulu: ${missing.join(", ")}.`,
        400,
      );
    }

    if (
      target.student &&
      (target.student._count.grades > 0 ||
        target.student._count.behaviorLogs > 0 ||
        target.student._count.parents > 0)
    ) {
      return jsonError(
        "Role tidak dapat diubah: mahasiswa masih memiliki nilai, catatan perilaku, atau tautan orang tua. Bersihkan data terkait terlebih dahulu.",
        409,
      );
    }

    if (
      target.lecturer &&
      (target.lecturer._count.grades > 0 ||
        target.lecturer._count.behaviorLogs > 0)
    ) {
      return jsonError(
        "Role tidak dapat diubah: dosen masih memiliki nilai atau catatan perilaku. Bersihkan data terkait terlebih dahulu.",
        409,
      );
    }

    if (target.parent && target.parent._count.children > 0) {
      return jsonError(
        "Role tidak dapat diubah: orang tua masih tertaut ke mahasiswa. Hapus tautan terlebih dahulu.",
        409,
      );
    }
  } else {
    if (
      target.role === "DOSEN" &&
      !target.lecturer &&
      (data.nama !== undefined ||
        data.identifierType !== undefined ||
        data.identifierNumber !== undefined ||
        data.employmentStatus !== undefined)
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
        data.semester !== undefined ||
        data.fundingType !== undefined)
    ) {
      return jsonError("Profil mahasiswa tidak ditemukan.", 409);
    }

    if (
      target.role === "ORTU" &&
      !target.parent &&
      (data.nama !== undefined ||
        data.phone !== undefined ||
        data.noHp !== undefined)
    ) {
      return jsonError("Profil orang tua tidak ditemukan.", 409);
    }
  }

  if (nextRole === "MAHASISWA" && data.parentIds && data.parentIds.length > 0) {
    const found = await prisma.parent.count({
      where: { id: { in: data.parentIds } },
    });
    if (found !== data.parentIds.length) {
      return jsonError("Salah satu akun orang tua tidak ditemukan.", 404);
    }
  }

  if (nextRole === "ORTU" && data.studentIds && data.studentIds.length > 0) {
    const found = await prisma.student.count({
      where: { id: { in: data.studentIds } },
    });
    if (found !== data.studentIds.length) {
      return jsonError("Salah satu akun mahasiswa tidak ditemukan.", 404);
    }
  }

  const passwordHash = data.password
    ? await bcrypt.hash(data.password, BCRYPT_ROUNDS)
    : undefined;

  const shouldRevokeSessions =
    Boolean(passwordHash) ||
    data.isActive === false ||
    data.email !== undefined ||
    roleChanged;
  const keepCurrentSessionId =
    id === auth.user.id ? auth.user.sessionId : undefined;
  let revokedSessionCount = 0;
  let settledInvoices = 0;

  try {
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id },
        data: {
          ...(data.email !== undefined ? { email: data.email } : {}),
          ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
          ...(passwordHash ? { passwordHash } : {}),
          ...(roleChanged ? { role: nextRole } : {}),
          ...(nextPhone !== undefined ? { phone: nextPhone } : {}),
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

      if (roleChanged) {
        if (target.student) {
          await tx.student.delete({ where: { userId: id } });
        }
        if (target.lecturer) {
          await tx.lecturer.delete({ where: { userId: id } });
        }
        if (target.parent) {
          await tx.parent.delete({ where: { userId: id } });
        }

        switch (nextRole) {
          case "DOSEN": {
            const identifierNumber = data.identifierNumber ?? null;
            await tx.lecturer.create({
              data: {
                userId: id,
                nama: data.nama ?? "",
                identifierType: identifierNumber
                  ? (data.identifierType ?? "NIDN")
                  : null,
                identifierNumber,
                employmentStatus: data.employmentStatus ?? "TETAP",
              },
            });
            break;
          }
          case "MAHASISWA":
            await tx.student.create({
              data: {
                userId: id,
                nim: data.nim ?? "",
                nik: data.nik ?? "",
                nama: data.nama ?? "",
                prodi: data.prodi ?? "",
                semester: data.semester ?? 1,
                fundingType: data.fundingType ?? "MANDIRI",
              },
            });
            break;
          case "ORTU":
            await tx.parent.create({
              data: {
                userId: id,
                nama: data.nama ?? "",
                noHp: nextPhone ?? "",
              },
            });
            break;
          case "ADMIN":
            break;
        }
      } else {
        switch (target.role) {
          case "DOSEN": {
            const profileData: {
              nama?: string;
              identifierType?: "NIDN" | "NIDK" | null;
              identifierNumber?: string | null;
              employmentStatus?: "TETAP" | "KONTRAK";
            } = {};
            if (data.nama !== undefined) profileData.nama = data.nama;
            if (data.employmentStatus !== undefined) {
              profileData.employmentStatus = data.employmentStatus;
            }
            if (data.identifierNumber !== undefined) {
              profileData.identifierNumber = data.identifierNumber;
              profileData.identifierType =
                data.identifierNumber === null
                  ? null
                  : (data.identifierType ?? "NIDN");
            } else if (data.identifierType !== undefined) {
              profileData.identifierType = data.identifierType;
            }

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
              fundingType?: "BEASISWA" | "MANDIRI";
            } = {};
            if (data.nama !== undefined) profileData.nama = data.nama;
            if (data.fundingType !== undefined) {
              profileData.fundingType = data.fundingType;
            }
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

            if (data.fundingType === "BEASISWA") {
              const student = await tx.student.findUnique({
                where: { userId: id },
                select: { id: true },
              });

              if (student) {
                settledInvoices += await settleScholarshipInvoices(
                  tx,
                  student.id,
                );
              }
            }
            break;
          }
          case "ORTU": {
            const profileData: { nama?: string; noHp?: string } = {};
            if (data.nama !== undefined) profileData.nama = data.nama;
            if (nextPhone !== undefined) profileData.noHp = nextPhone;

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
      }

      if (nextRole === "ORTU" && data.studentIds !== undefined) {
        const parent = await tx.parent.findUnique({
          where: { userId: id },
          select: { id: true },
        });

        if (parent) {
          await tx.parentStudent.deleteMany({ where: { parentId: parent.id } });
          if (data.studentIds.length > 0) {
            await tx.parentStudent.createMany({
              data: data.studentIds.map((studentId) => ({
                parentId: parent.id,
                studentId,
              })),
              skipDuplicates: true,
            });
          }
        }
      }

      if (nextRole === "MAHASISWA" && data.parentIds !== undefined) {
        const student = await tx.student.findUnique({
          where: { userId: id },
          select: { id: true },
        });

        if (student) {
          await tx.parentStudent.deleteMany({
            where: { studentId: student.id },
          });
          if (data.parentIds.length > 0) {
            await tx.parentStudent.createMany({
              data: data.parentIds.map((parentId) => ({
                parentId,
                studentId: student.id,
              })),
              skipDuplicates: true,
            });
          }
        }
      }
    });

    await recordAuditEvent({
      action: "USER_UPDATE",
      actor: auth.user,
      entityType: "user",
      entityId: id,
      metadata: {
        role: nextRole,
        previousRole: target.role,
        roleChanged,
        changedFields: Object.keys(data)
          .filter((field) => field !== "password")
          .sort()
          .join(",") || "password",
        passwordChanged: Boolean(passwordHash),
        sessionsRevoked: revokedSessionCount,
        settledInvoices,
      },
      request,
    });

    revalidateDashboardData();

    return jsonOk({
      id,
      email: data.email ?? target.email,
      role: nextRole,
      isActive: data.isActive ?? target.isActive,
      settledInvoices,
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

    revalidateDashboardData();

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
