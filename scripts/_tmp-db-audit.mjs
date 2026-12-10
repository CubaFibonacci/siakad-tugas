import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const [courses, classes, enrollments, schedules, assignments, attendances, grades, behaviors, invoices, students] = await Promise.all([
    prisma.course.count(),
    prisma.classSection.count(),
    prisma.enrollment.count(),
    prisma.classSchedule.count(),
    prisma.assignment.count(),
    prisma.attendance.count(),
    prisma.grade.count(),
    prisma.behaviorLog.count(),
    prisma.financeInvoice.count(),
    prisma.student.count(),
  ]);
  console.log({ courses, classes, enrollments, schedules, assignments, attendances, grades, behaviors, invoices, students });

  const classRows = await prisma.classSection.findMany({
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      nama: true,
      createdAt: true,
      course: { select: { kode: true, nama: true, semester: true } },
      lecturer: { select: { nama: true } },
      _count: { select: { enrollments: true, assignments: true, attendances: true, grades: true } },
    },
  });
  console.log("\nCLASSES:");
  for (const row of classRows) {
    console.log(`${row.course.kode} ${row.nama} | ${row.lecturer.nama} | enroll=${row._count.enrollments} assignments=${row._count.assignments} attendance=${row._count.attendances} grades=${row._count.grades} | created=${row.createdAt.toISOString()}`);
  }

  const assignmentRows = await prisma.assignment.findMany({
    select: {
      id: true,
      judul: true,
      classId: true,
      createdAt: true,
      classSection: { select: { nama: true, course: { select: { kode: true, semester: true } } } },
      _count: { select: { submissions: true } },
    },
  });
  console.log("\nASSIGNMENTS:", assignmentRows);

  const studentRows = await prisma.student.findMany({
    select: { id: true, nim: true, nama: true, semester: true, fundingType: true, _count: { select: { enrollments: true, grades: true, attendances: true, invoices: true, submissions: true } } },
  });
  console.log("\nSTUDENTS:", studentRows);
}

main().finally(() => prisma.$disconnect());
