import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";

import { recordAuditEvent } from "@/lib/audit/log";
import { requireApiRole } from "@/lib/auth/api";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk } from "@/lib/api/response";
import {
  prismaErrorCode,
  uniqueConstraintMessage,
} from "@/lib/api/prisma-errors";
import {
  readJsonBody,
  rejectCrossOrigin,
  validationError,
} from "@/lib/api/request";
import { getAdminUsers } from "@/lib/data/admin";
import {
  createUserSchema,
  userQuerySchema,
} from "@/lib/validation/admin";

const BCRYPT_ROUNDS = 12;

export async function GET(request: Request) {
  const auth = await requireApiRole("ADMIN");
  if (!auth.ok) {
    return auth.response;
  }

  const url = new URL(request.url);
  const parsed = userQuerySchema.safeParse({
    q: url.searchParams.get("q") ?? undefined,
    role: url.searchParams.get("role") ?? undefined,
  });

  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const users = await getAdminUsers();
  const query = parsed.data.q?.toLowerCase();
  const role = parsed.data.role;

  const filtered = users.filter((user) => {
    if (role && user.role !== role) {
      return false;
    }
    if (!query) {
      return true;
    }

    const haystack = [
      user.email,
      user.student?.nama,
      user.student?.nim,
      user.student?.nik,
      user.lecturer?.nama,
      user.lecturer?.identifierType,
      user.lecturer?.identifierNumber,
      user.lecturer?.nidn,
      user.parent?.nama,
      user.parent?.noHp,
      ...(user.student?.parents.map((parent) => parent.nama) ?? []),
      ...(user.parent?.children.map((child) => `${child.nama} ${child.nim}`) ?? []),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return haystack.includes(query);
  });

  return jsonOk(filtered);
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

  const parsed = createUserSchema.safeParse(body.value);
  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const data = parsed.data;
  const passwordHash = await bcrypt.hash(data.password, BCRYPT_ROUNDS);

  if (data.role === "MAHASISWA" && data.parentIds && data.parentIds.length > 0) {
    const found = await prisma.parent.count({
      where: { id: { in: data.parentIds } },
    });
    if (found !== data.parentIds.length) {
      return jsonError("Salah satu akun orang tua tidak ditemukan.", 404);
    }
  }

  if (data.role === "ORTU" && data.studentIds && data.studentIds.length > 0) {
    const found = await prisma.student.count({
      where: { id: { in: data.studentIds } },
    });
    if (found !== data.studentIds.length) {
      return jsonError("Salah satu akun mahasiswa tidak ditemukan.", 404);
    }
  }

  try {
    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email: data.email,
          passwordHash,
          role: data.role,
          isActive: true,
        },
      });

      switch (data.role) {
        case "DOSEN": {
          const identifierNumber = data.identifierNumber ?? data.nidn ?? null;

          await tx.lecturer.create({
            data: {
              userId: created.id,
              identifierType: identifierNumber
                ? (data.identifierType ?? "NIDN")
                : null,
              identifierNumber,
              nama: data.nama,
            },
          });
          break;
        }
        case "MAHASISWA": {
          const student = await tx.student.create({
            data: {
              userId: created.id,
              nim: data.nim,
              nik: data.nik,
              nama: data.nama,
              prodi: data.prodi,
              semester: data.semester,
            },
            select: { id: true },
          });

          if (data.parentIds && data.parentIds.length > 0) {
            await tx.parentStudent.createMany({
              data: data.parentIds.map((parentId) => ({
                parentId,
                studentId: student.id,
              })),
              skipDuplicates: true,
            });
          }
          break;
        }
        case "ORTU": {
          const parent = await tx.parent.create({
            data: {
              userId: created.id,
              nama: data.nama,
              noHp: data.noHp,
            },
            select: { id: true },
          });

          if (data.studentIds && data.studentIds.length > 0) {
            await tx.parentStudent.createMany({
              data: data.studentIds.map((studentId) => ({
                parentId: parent.id,
                studentId,
              })),
              skipDuplicates: true,
            });
          }
          break;
        }
        case "ADMIN":
          break;
      }

      return created;
    });

    await recordAuditEvent({
      action: "USER_CREATE",
      actor: auth.user,
      entityType: "user",
      entityId: user.id,
      metadata: { role: user.role, email: user.email },
      request,
    });

    return jsonOk(
      {
        id: user.id,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
      },
      201,
    );
  } catch (error) {
    if (prismaErrorCode(error) === "P2002") {
      return jsonError(uniqueConstraintMessage(error), 409);
    }

    console.error("Gagal membuat pengguna:", error);
    return jsonError("Gagal membuat pengguna.", 500);
  }
}

export function PUT() {
  return new NextResponse(null, {
    status: 405,
    headers: { Allow: "GET, POST", "Cache-Control": "no-store" },
  });
}

export function PATCH() {
  return new NextResponse(null, {
    status: 405,
    headers: { Allow: "GET, POST", "Cache-Control": "no-store" },
  });
}

export function DELETE() {
  return new NextResponse(null, {
    status: 405,
    headers: { Allow: "GET, POST", "Cache-Control": "no-store" },
  });
}
