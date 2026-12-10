import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE } from "./config";
import { verifySessionToken, type SessionPayload } from "./jwt";
import { isAppRole, type AppRole } from "./roles";

export const getSession = cache(async (): Promise<SessionPayload | null> => {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (!token) {
    return null;
  }

  return verifySessionToken(token);
});

export type SessionStudentProfile = {
  id: string;
  nim: string;
  nik: string;
  nama: string;
  prodi: string;
  semester: number;
};

export type SessionParentProfile = {
  id: string;
  nama: string;
  noHp: string;
};

export type SessionLecturerProfile = {
  id: string;
  nama: string;
};

export type SessionUser = {
  id: string;
  email: string;
  role: AppRole;
  sessionId: string;
  displayName: string;
  studentId: string | null;
  parentId: string | null;
  lecturerId: string | null;
  student: SessionStudentProfile | null;
  parent: SessionParentProfile | null;
  lecturer: SessionLecturerProfile | null;
};

export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const session = await getSession();
  if (!session) {
    return null;
  }

  const record = await prisma.userSession.findUnique({
    where: { id: session.sessionId },
    select: {
      userId: true,
      expiresAt: true,
      revokedAt: true,
      user: {
        select: {
          id: true,
          email: true,
          role: true,
          isActive: true,
          student: {
            select: {
              id: true,
              nim: true,
              nik: true,
              nama: true,
              prodi: true,
              semester: true,
            },
          },
          parent: { select: { id: true, nama: true, noHp: true } },
          lecturer: { select: { id: true, nama: true } },
        },
      },
    },
  });

  if (
    !record ||
    record.revokedAt !== null ||
    record.expiresAt.getTime() <= Date.now() ||
    record.userId !== session.userId
  ) {
    return null;
  }

  const user = record.user;

  if (
    !user ||
    !user.isActive ||
    !isAppRole(user.role) ||
    user.role !== session.role
  ) {
    return null;
  }

  const profile = user.student ?? user.parent ?? user.lecturer;

  return {
    id: user.id,
    email: user.email,
    role: user.role,
    sessionId: session.sessionId,
    displayName: profile?.nama ?? user.email,
    studentId: user.student?.id ?? null,
    parentId: user.parent?.id ?? null,
    lecturerId: user.lecturer?.id ?? null,
    student: user.student,
    parent: user.parent,
    lecturer: user.lecturer,
  };
});

export async function requireSessionUser(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const user = await getSessionUser();
  if (!user) {
    redirect("/api/auth/clear-session");
  }

  return user;
}

export async function requireRole(role: AppRole): Promise<SessionUser> {
  const user = await requireSessionUser();

  if (user.role !== role) {
    redirect("/forbidden");
  }

  return user;
}
