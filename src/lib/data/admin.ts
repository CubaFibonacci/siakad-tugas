import "server-only";

import type {
  AdminStudentRow,
  AdminUserRow,
  AuditLogRow,
  AuditOverview,
  ParentLinkData,
} from "@/lib/dto";
import type { AuditAction } from "@/lib/audit/actions";
import {
  AUDIT_ACTIONS,
  auditActionLabel,
} from "@/lib/audit/actions";
import { averageScore } from "@/lib/academic";
import { prisma } from "@/lib/prisma";

const MUTATION_ACTIONS = AUDIT_ACTIONS.filter(
  (action) => !action.startsWith("AUTH_"),
);

export async function getAdminUsers(): Promise<AdminUserRow[]> {
  const users = await prisma.user.findMany({
    orderBy: [{ role: "asc" }, { email: "asc" }],
    select: {
      id: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
      student: {
        select: {
          id: true,
          nim: true,
          nik: true,
          nama: true,
          prodi: true,
          semester: true,
          _count: { select: { grades: true, behaviorLogs: true } },
        },
      },
      lecturer: {
        select: {
          id: true,
          nidn: true,
          nama: true,
          _count: { select: { grades: true, behaviorLogs: true } },
        },
      },
      parent: {
        select: {
          id: true,
          nama: true,
          noHp: true,
          _count: { select: { children: true } },
        },
      },
    },
  });

  return users.map((user) => ({
    id: user.id,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt.toISOString(),
    student: user.student
      ? {
          id: user.student.id,
          nim: user.student.nim,
          nik: user.student.nik,
          nama: user.student.nama,
          prodi: user.student.prodi,
          semester: user.student.semester,
          gradeCount: user.student._count.grades,
          behaviorCount: user.student._count.behaviorLogs,
        }
      : null,
    lecturer: user.lecturer
      ? {
          id: user.lecturer.id,
          nidn: user.lecturer.nidn,
          nama: user.lecturer.nama,
          gradeCount: user.lecturer._count.grades,
          behaviorCount: user.lecturer._count.behaviorLogs,
        }
      : null,
    parent: user.parent
      ? {
          id: user.parent.id,
          nama: user.parent.nama,
          noHp: user.parent.noHp,
          childCount: user.parent._count.children,
        }
      : null,
  }));
}

export async function getParentLinkData(): Promise<ParentLinkData> {
  const [parents, students] = await Promise.all([
    prisma.parent.findMany({
      orderBy: { nama: "asc" },
      select: {
        id: true,
        nama: true,
        noHp: true,
        user: { select: { email: true } },
        children: {
          orderBy: { student: { nama: "asc" } },
          select: {
            student: { select: { id: true, nim: true, nama: true } },
          },
        },
      },
    }),
    prisma.student.findMany({
      orderBy: { nama: "asc" },
      select: {
        id: true,
        nim: true,
        nama: true,
        prodi: true,
        semester: true,
      },
    }),
  ]);

  return {
    parents: parents.map((parent) => ({
      id: parent.id,
      nama: parent.nama,
      email: parent.user.email,
      noHp: parent.noHp,
      children: parent.children.map((link) => ({
        studentId: link.student.id,
        nim: link.student.nim,
        nama: link.student.nama,
      })),
    })),
    students,
  };
}

export async function getAdminAcademicOverview(): Promise<AdminStudentRow[]> {
  const students = await prisma.student.findMany({
    orderBy: { nama: "asc" },
    select: {
      id: true,
      nim: true,
      nik: true,
      nama: true,
      prodi: true,
      semester: true,
      grades: { select: { nilaiAngka: true } },
      _count: { select: { behaviorLogs: true } },
      parents: {
        select: {
          parent: { select: { id: true, nama: true } },
        },
      },
    },
  });

  return students.map((student) => ({
    id: student.id,
    nim: student.nim,
    nik: student.nik,
    nama: student.nama,
    prodi: student.prodi,
    semester: student.semester,
    gradeCount: student.grades.length,
    behaviorCount: student._count.behaviorLogs,
    averageScore: averageScore(student.grades.map((grade) => grade.nilaiAngka)),
    parents: student.parents.map((link) => link.parent),
  }));
}

function summarizeMetadata(value: unknown): string | null {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value !== "object" || Array.isArray(value)) {
    return String(value);
  }

  return Object.entries(value as Record<string, unknown>)
    .map(([key, entry]) => {
      const printable =
        typeof entry === "object" && entry !== null
          ? JSON.stringify(entry)
          : String(entry);
      return `${key}: ${printable}`;
    })
    .join(" · ");
}

export async function getAuditLogs({
  action,
  q,
  limit = 100,
}: {
  action?: AuditAction;
  q?: string;
  limit?: number;
} = {}): Promise<AuditLogRow[]> {
  const query = q?.trim();

  const logs = await prisma.auditLog.findMany({
    where: {
      ...(action ? { action } : {}),
      ...(query
        ? {
            OR: [
              { actorEmail: { contains: query, mode: "insensitive" } },
              { entityId: { contains: query, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: {
      id: true,
      actorEmail: true,
      actorRole: true,
      action: true,
      entityType: true,
      entityId: true,
      metadata: true,
      ipHash: true,
      createdAt: true,
    },
  });

  return logs.map((log) => ({
    id: log.id,
    actorEmail: log.actorEmail,
    actorRole: log.actorRole,
    action: log.action,
    actionLabel: auditActionLabel(log.action),
    entityType: log.entityType,
    entityId: log.entityId,
    metadataText: summarizeMetadata(log.metadata),
    ipHash: log.ipHash ? log.ipHash.slice(0, 12) : null,
    createdAt: log.createdAt.toISOString(),
  }));
}

export async function getAuditOverview(): Promise<AuditOverview> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const [totalEvents, failedLogins24h, mutations24h, activeSessions] =
    await Promise.all([
      prisma.auditLog.count(),
      prisma.auditLog.count({
        where: { action: "AUTH_LOGIN_FAILED", createdAt: { gte: since } },
      }),
      prisma.auditLog.count({
        where: {
          action: { in: MUTATION_ACTIONS },
          createdAt: { gte: since },
        },
      }),
      prisma.userSession.count({
        where: { revokedAt: null, expiresAt: { gt: new Date() } },
      }),
    ]);

  return { totalEvents, failedLogins24h, mutations24h, activeSessions };
}
