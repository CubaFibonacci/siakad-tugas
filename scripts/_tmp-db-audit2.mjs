import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const classes = await prisma.classSection.findMany({
    select: {
      id: true,
      nama: true,
      course: { select: { kode: true, nama: true, semester: true } },
      assignments: {
        select: { id: true, judul: true, deadline: true },
      },
      _count: { select: { enrollments: true } },
    },
  });
  console.dir(classes, { depth: 6 });

  const gradeSemesters = await prisma.grade.groupBy({
    by: ["semester"],
    _count: { _all: true },
  });
  console.log("grade semesters", gradeSemesters);

  const student = await prisma.student.findFirst({
    where: { nim: "2024010001" },
    select: {
      id: true,
      nama: true,
      semester: true,
      enrollments: {
        select: {
          classSection: {
            select: {
              nama: true,
              course: { select: { kode: true, semester: true } },
            },
          },
        },
      },
      grades: { select: { semester: true, mataKuliah: true, nilaiHuruf: true } },
    },
  });
  console.dir(student, { depth: 6 });
}

main().finally(() => prisma.$disconnect());
