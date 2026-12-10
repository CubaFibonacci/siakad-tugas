import "server-only";

import type { AppRole } from "@/lib/auth/roles";
import type {
  AcademicEventRow,
  AdminStudentRow,
  AdminUserRow,
  AuditLogRow,
  AuditOverview,
  FinanceInvoiceRow,
  ParentLinkData,
  ParentOption,
  StudentFundingRow,
  StudentOption,
} from "@/lib/dto";
import type { AuditAction } from "@/lib/audit/actions";
import {
  AUDIT_ACTIONS,
  auditActionLabel,
} from "@/lib/audit/actions";
import { calculateGradeMetrics } from "@/lib/academic";
import { withWaiverNote } from "@/lib/data/finance";
import { prisma } from "@/lib/prisma";

const MUTATION_ACTIONS = AUDIT_ACTIONS.filter(
  (action) => !action.startsWith("AUTH_"),
);

export async function getAdminUsers(role?: AppRole): Promise<AdminUserRow[]> {
  const users = await prisma.user.findMany({
    where: role ? { role } : undefined,
    orderBy: [{ role: "asc" }, { email: "asc" }],
    select: {
      id: true,
      email: true,
      phone: true,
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
          fundingType: true,
          _count: { select: { grades: true, behaviorLogs: true } },
          parents: {
            orderBy: { parent: { nama: "asc" } },
            select: {
              parent: { select: { id: true, nama: true, noHp: true } },
            },
          },
        },
      },
      lecturer: {
        select: {
          id: true,
          identifierType: true,
          identifierNumber: true,
          employmentStatus: true,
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
          children: {
            orderBy: { student: { nama: "asc" } },
            select: {
              student: { select: { id: true, nim: true, nama: true } },
            },
          },
        },
      },
    },
  });

  return users.map((user) => ({
    id: user.id,
    email: user.email,
    phone: user.phone,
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
          fundingType: user.student.fundingType,
          gradeCount: user.student._count.grades,
          behaviorCount: user.student._count.behaviorLogs,
          parents: user.student.parents.map((link) => link.parent),
        }
      : null,
    lecturer: user.lecturer
      ? {
          id: user.lecturer.id,
          identifierType: user.lecturer.identifierType,
          identifierNumber: user.lecturer.identifierNumber,
          nidn: user.lecturer.identifierNumber,
          employmentStatus: user.lecturer.employmentStatus,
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
          children: user.parent.children.map((link) => link.student),
        }
      : null,
  }));
}

export async function getStudentOptions(): Promise<StudentOption[]> {
  return prisma.student.findMany({
    orderBy: { nama: "asc" },
    select: {
      id: true,
      nim: true,
      nama: true,
      prodi: true,
      semester: true,
    },
  });
}

export async function getParentOptions(): Promise<ParentOption[]> {
  const parents = await prisma.parent.findMany({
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
  });

  return parents.map((parent) => ({
    id: parent.id,
    nama: parent.nama,
    email: parent.user.email,
    noHp: parent.noHp,
    children: parent.children.map((link) => ({
      studentId: link.student.id,
      nim: link.student.nim,
      nama: link.student.nama,
    })),
  }));
}

export async function getParentLinkData(): Promise<ParentLinkData> {
  const [parents, students] = await Promise.all([
    getParentOptions(),
    getStudentOptions(),
  ]);

  return {
    parents,
    students,
  };
}

export async function getFinanceInvoices(): Promise<FinanceInvoiceRow[]> {
  const invoices = await prisma.financeInvoice.findMany({
    orderBy: [{ jatuhTempo: "asc" }, { createdAt: "desc" }],
    select: {
      id: true,
      studentId: true,
      jenis: true,
      periode: true,
      jumlah: true,
      jatuhTempo: true,
      status: true,
      jumlahDibayar: true,
      catatan: true,
      createdAt: true,
      updatedAt: true,
      student: { select: { nim: true, nama: true, fundingType: true } },
      _count: { select: { payments: true } },
    },
  });

  return invoices.map((invoice) => {
    const isScholarship = invoice.student.fundingType === "BEASISWA";

    return {
      id: invoice.id,
      studentId: invoice.studentId,
      studentNim: invoice.student.nim,
      studentNama: invoice.student.nama,
      jenis: invoice.jenis,
      periode: invoice.periode,
      jumlah: invoice.jumlah,
      jatuhTempo: invoice.jatuhTempo.toISOString(),
      status: isScholarship ? "PAID" : invoice.status,
      jumlahDibayar: isScholarship ? invoice.jumlah : invoice.jumlahDibayar,
      catatan: isScholarship
        ? withWaiverNote(invoice.catatan)
        : invoice.catatan,
      paymentCount: invoice._count.payments,
      createdAt: invoice.createdAt.toISOString(),
      updatedAt: invoice.updatedAt.toISOString(),
    };
  });
}

const academicEventSelect = {
  id: true,
  lecturerId: true,
  judul: true,
  deskripsi: true,
  tipe: true,
  mulai: true,
  selesai: true,
  lokasi: true,
  createdAt: true,
  updatedAt: true,
  lecturer: { select: { nama: true } },
} as const;

type AcademicEventQueryRow = {
  id: string;
  lecturerId: string | null;
  judul: string;
  deskripsi: string | null;
  tipe: AcademicEventRow["tipe"];
  mulai: Date;
  selesai: Date | null;
  lokasi: string | null;
  createdAt: Date;
  updatedAt: Date;
  lecturer: { nama: string } | null;
};

function mapAcademicEvent(event: AcademicEventQueryRow): AcademicEventRow {
  return {
    id: event.id,
    lecturerId: event.lecturerId,
    lecturerNama: event.lecturer?.nama ?? null,
    judul: event.judul,
    deskripsi: event.deskripsi,
    tipe: event.tipe,
    mulai: event.mulai.toISOString(),
    selesai: event.selesai?.toISOString() ?? null,
    lokasi: event.lokasi,
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
  };
}

export async function getAcademicEvents(): Promise<AcademicEventRow[]> {
  const events = await prisma.academicEvent.findMany({
    orderBy: [{ mulai: "asc" }, { judul: "asc" }],
    select: academicEventSelect,
  });

  return events.map(mapAcademicEvent);
}

export async function getGlobalAcademicEvents(): Promise<AcademicEventRow[]> {
  const events = await prisma.academicEvent.findMany({
    where: { lecturerId: null },
    orderBy: [{ mulai: "asc" }, { judul: "asc" }],
    select: academicEventSelect,
  });

  return events.map(mapAcademicEvent);
}

export async function getAcademicEventsForLecturer(
  lecturerId: string,
): Promise<AcademicEventRow[]> {
  const events = await prisma.academicEvent.findMany({
    where: {
      OR: [{ lecturerId: null }, { lecturerId }],
    },
    orderBy: [{ mulai: "asc" }, { judul: "asc" }],
    select: academicEventSelect,
  });

  return events.map(mapAcademicEvent);
}

export async function getStudentFundingOverview(): Promise<
  StudentFundingRow[]
> {
  const students = await prisma.student.findMany({
    orderBy: [{ fundingType: "asc" }, { nama: "asc" }],
    select: {
      id: true,
      nim: true,
      nama: true,
      prodi: true,
      semester: true,
      fundingType: true,
      invoices: {
        select: { jumlah: true, jumlahDibayar: true },
      },
    },
  });

  return students.map((student) => ({
    id: student.id,
    nim: student.nim,
    nama: student.nama,
    prodi: student.prodi,
    semester: student.semester,
    fundingType: student.fundingType,
    invoiceCount: student.invoices.length,
    totalTagihan: student.invoices.reduce(
      (total, invoice) => total + invoice.jumlah,
      0,
    ),
    totalDibayar: student.invoices.reduce(
      (total, invoice) => total + invoice.jumlahDibayar,
      0,
    ),
  }));
}

export async function getAdminAcademicOverview(
  semester?: number,
): Promise<AdminStudentRow[]> {
  const [students, grades] = await Promise.all([
    prisma.student.findMany({
      orderBy: { nama: "asc" },
      select: {
        id: true,
        nim: true,
        nik: true,
        nama: true,
        prodi: true,
        semester: true,
        fundingType: true,
        _count: { select: { behaviorLogs: true } },
        parents: {
          select: {
            parent: { select: { id: true, nama: true } },
          },
        },
      },
    }),
    prisma.grade.findMany({
      select: {
        studentId: true,
        nilaiAngka: true,
        nilaiHuruf: true,
        sks: true,
        semester: true,
      },
    }),
  ]);

  const activeSemester =
    semester ??
    Math.max(1, ...students.map((student) => student.semester));

  const gradesByStudent = new Map<
    string,
    Array<{
      nilaiAngka: number;
      nilaiHuruf: string;
      sks: number;
      semester: number;
    }>
  >();

  for (const grade of grades) {
    const bucket = gradesByStudent.get(grade.studentId) ?? [];
    bucket.push(grade);
    gradesByStudent.set(grade.studentId, bucket);
  }

  return students.map((student) => {
    const studentGrades = gradesByStudent.get(student.id) ?? [];
    const metrics = calculateGradeMetrics(studentGrades, activeSemester);

    return {
      id: student.id,
      nim: student.nim,
      nik: student.nik,
      nama: student.nama,
      prodi: student.prodi,
      semester: student.semester,
      fundingType: student.fundingType,
      gradeCount: studentGrades.length,
      behaviorCount: student._count.behaviorLogs,
      averageScore: metrics.averageScore,
      ipk: metrics.ipk,
      ips: metrics.ips,
      totalSks: metrics.totalSks,
      semesterSks: metrics.semesterSks,
      parents: student.parents.map((link) => link.parent),
    };
  });
}

export function resolveAdminSemester(
  students: AdminStudentRow[],
  requested?: number,
): number {
  if (requested) {
    return requested;
  }

  return Math.max(1, ...students.map((student) => student.semester));
}

export async function getAdminActiveSemester(): Promise<number> {
  const result = await prisma.student.aggregate({
    _max: { semester: true },
  });

  return Math.max(1, result._max.semester ?? 1);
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
  const now = new Date();
  const since = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const mutationActions = [...MUTATION_ACTIONS];

  const [row] = await prisma.$queryRaw<AuditOverview[]>`
    SELECT
      (SELECT COUNT(*)::int FROM "AuditLog") AS "totalEvents",
      (SELECT COUNT(*)::int FROM "AuditLog" WHERE "action" = 'AUTH_LOGIN_FAILED' AND "createdAt" >= ${since}) AS "failedLogins24h",
      (SELECT COUNT(*)::int FROM "AuditLog" WHERE "action" = ANY(${mutationActions}::text[]) AND "createdAt" >= ${since}) AS "mutations24h",
      (SELECT COUNT(*)::int FROM "UserSession" WHERE "revokedAt" IS NULL AND "expiresAt" > ${now}) AS "activeSessions"
  `;

  return (
    row ?? {
      totalEvents: 0,
      failedLogins24h: 0,
      mutations24h: 0,
      activeSessions: 0,
    }
  );
}
