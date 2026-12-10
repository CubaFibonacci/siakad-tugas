import "server-only";

import type {
  AssignmentRow,
  AttendanceStatusValue,
  ClassDetail,
  ClassRow,
  ClassScheduleRow,
  ClassStudentRow,
  ImportantNotification,
  LecturerAttendanceData,
  LecturerClassOption,
  StudentAttendanceRow,
  StudentFundingTypeValue,
  StudentInvoiceRow,
} from "@/lib/dto";
import { SCHOLARSHIP_WAIVER_NOTE } from "@/lib/finance";
import { prisma } from "@/lib/prisma";

export { dayLabel } from "@/lib/schedule";

type ClassQueryRow = {
  id: string;
  nama: string;
  ruang: string | null;
  lecturerId: string;
  courseId: string;
  course: {
    kode: string;
    nama: string;
    sks: number;
    semester: number;
    prodi: string;
  };
  lecturer: { nama: string };
  schedules: Array<{
    id: string;
    hari: number;
    mulai: string;
    selesai: string;
    ruang: string;
  }>;
  _count: {
    enrollments: number;
    schedules: number;
    assignments: number;
  };
};

function mapSchedule(
  row: {
    id: string;
    hari: number;
    mulai: string;
    selesai: string;
    ruang: string;
  },
  classRow: {
    id: string;
    nama: string;
    courseId: string;
    course: { kode: string; nama: string; sks: number; semester: number; prodi: string };
    lecturer: { nama: string };
  },
): ClassScheduleRow {
  return {
    id: row.id,
    classId: classRow.id,
    className: classRow.nama,
    courseId: classRow.courseId,
    courseKode: classRow.course.kode,
    courseNama: classRow.course.nama,
    sks: classRow.course.sks,
    semester: classRow.course.semester,
    prodi: classRow.course.prodi,
    hari: row.hari,
    mulai: row.mulai,
    selesai: row.selesai,
    ruang: row.ruang,
    lecturerNama: classRow.lecturer.nama,
  };
}

function mapClass(row: ClassQueryRow): ClassRow {
  const today = new Date().getDay();
  const sortedSchedules = [...row.schedules].sort((a, b) => {
    const aDistance = (a.hari - today + 7) % 7;
    const bDistance = (b.hari - today + 7) % 7;
    return aDistance - bDistance || a.mulai.localeCompare(b.mulai);
  });
  const next = sortedSchedules[0] ?? null;

  return {
    id: row.id,
    nama: row.nama,
    courseId: row.courseId,
    courseKode: row.course.kode,
    courseNama: row.course.nama,
    sks: row.course.sks,
    semester: row.course.semester,
    prodi: row.course.prodi,
    ruang: row.ruang,
    lecturerId: row.lecturerId,
    lecturerNama: row.lecturer.nama,
    studentCount: row._count.enrollments,
    scheduleCount: row._count.schedules,
    assignmentCount: row._count.assignments,
    nextSchedule: next
      ? mapSchedule(next, {
          id: row.id,
          nama: row.nama,
          courseId: row.courseId,
          course: row.course,
          lecturer: row.lecturer,
        })
      : null,
  };
}

const classSelect = {
  id: true,
  nama: true,
  ruang: true,
  lecturerId: true,
  courseId: true,
  course: {
    select: { kode: true, nama: true, sks: true, semester: true, prodi: true },
  },
  lecturer: { select: { nama: true } },
  schedules: {
    orderBy: [{ hari: "asc" as const }, { mulai: "asc" as const }],
    select: {
      id: true,
      hari: true,
      mulai: true,
      selesai: true,
      ruang: true,
    },
  },
  _count: {
    select: { enrollments: true, schedules: true, assignments: true },
  },
};

export async function getClassesForLecturer(
  lecturerId: string,
): Promise<ClassRow[]> {
  const classes = await prisma.classSection.findMany({
    where: { lecturerId },
    orderBy: [{ course: { semester: "asc" } }, { course: { nama: "asc" } }],
    select: classSelect,
  });

  return classes.map(mapClass);
}

export async function getClassOptionsForLecturer(
  lecturerId: string,
): Promise<LecturerClassOption[]> {
  const classes = await prisma.classSection.findMany({
    where: { lecturerId },
    orderBy: [{ course: { semester: "asc" } }, { course: { nama: "asc" } }],
    select: {
      ...classSelect,
      enrollments: {
        orderBy: { student: { nama: "asc" } },
        select: {
          student: {
            select: {
              id: true,
              nim: true,
              nama: true,
              prodi: true,
              semester: true,
            },
          },
        },
      },
    },
  });

  return classes.map((row) => ({
    ...mapClass(row),
    students: row.enrollments.map((enrollment) => enrollment.student),
  }));
}

export async function getClassDetailForLecturer(
  lecturerId: string,
  classId: string,
): Promise<ClassDetail | null> {
  const classRow = await prisma.classSection.findFirst({
    where: { id: classId, lecturerId },
    select: {
      ...classSelect,
      enrollments: {
        orderBy: { student: { nama: "asc" } },
        select: {
          student: {
            select: {
              id: true,
              nim: true,
              nama: true,
              prodi: true,
              semester: true,
            },
          },
        },
      },
      assignments: {
        orderBy: { deadline: "asc" },
        select: {
          id: true,
          judul: true,
          deskripsi: true,
          deadline: true,
          createdAt: true,
          _count: { select: { submissions: { where: { submittedAt: { not: null } } } } },
        },
      },
      attendances: {
        select: { studentId: true, status: true },
      },
      grades: {
        select: {
          id: true,
          studentId: true,
          nilaiAngka: true,
          nilaiHuruf: true,
          sks: true,
        },
      },
    },
  });

  if (!classRow) {
    return null;
  }

  const base = mapClass(classRow);
  const statuses: AttendanceStatusValue[] = [
    "HADIR",
    "SAKIT",
    "IZIN",
    "ALFA",
  ];

  const attendanceByStudent = new Map<
    string,
    Record<AttendanceStatusValue, number>
  >();

  for (const row of classRow.enrollments) {
    attendanceByStudent.set(row.student.id, {
      HADIR: 0,
      SAKIT: 0,
      IZIN: 0,
      ALFA: 0,
    });
  }

  for (const attendance of classRow.attendances) {
    const bucket = attendanceByStudent.get(attendance.studentId);
    if (bucket) {
      bucket[attendance.status] += 1;
    }
  }

  const gradeByStudent = new Map(
    classRow.grades.map((grade) => [grade.studentId, grade]),
  );

  const students: ClassStudentRow[] = classRow.enrollments.map(
    (enrollment) => {
      const student = enrollment.student;
      const bucket = attendanceByStudent.get(student.id) ?? {
        HADIR: 0,
        SAKIT: 0,
        IZIN: 0,
        ALFA: 0,
      };
      const total = statuses.reduce(
        (sum, status) => sum + bucket[status],
        0,
      );
      const grade = gradeByStudent.get(student.id) ?? null;
      const attendanceRate = total > 0 ? bucket.HADIR / total : 0;
      const progressPercent = Math.round(
        (grade ? 60 : 0) + attendanceRate * 40,
      );

      return {
        studentId: student.id,
        nim: student.nim,
        nama: student.nama,
        prodi: student.prodi,
        semester: student.semester,
        attendance: {
          hadir: bucket.HADIR,
          sakit: bucket.SAKIT,
          izin: bucket.IZIN,
          alfa: bucket.ALFA,
          total,
        },
        grade: grade
          ? {
              id: grade.id,
              nilaiAngka: grade.nilaiAngka,
              nilaiHuruf: grade.nilaiHuruf,
              sks: grade.sks,
            }
          : null,
        progressPercent,
      };
    },
  );

  return {
    classRow: base,
    students,
    schedules: classRow.schedules.map((schedule) =>
      mapSchedule(schedule, {
        id: classRow.id,
        nama: classRow.nama,
        courseId: classRow.courseId,
        course: classRow.course,
        lecturer: classRow.lecturer,
      }),
    ),
    assignments: classRow.assignments.map((assignment) => ({
      id: assignment.id,
      classId: classRow.id,
      className: classRow.nama,
      courseKode: classRow.course.kode,
      courseNama: classRow.course.nama,
      semester: classRow.course.semester,
      judul: assignment.judul,
      deskripsi: assignment.deskripsi,
      deadline: assignment.deadline.toISOString(),
      isLate: assignment.deadline.getTime() < Date.now(),
      createdAt: assignment.createdAt.toISOString(),
      submittedCount: assignment._count.submissions,
      totalStudents: classRow._count.enrollments,
      submission: null,
    })),
  };
}

export async function getSchedulesForLecturer(
  lecturerId: string,
): Promise<ClassScheduleRow[]> {
  const classes = await prisma.classSection.findMany({
    where: { lecturerId },
    orderBy: [{ course: { semester: "asc" } }, { course: { nama: "asc" } }],
    select: {
      id: true,
      nama: true,
      courseId: true,
      course: {
        select: { kode: true, nama: true, sks: true, semester: true, prodi: true },
      },
      lecturer: { select: { nama: true } },
      schedules: {
        orderBy: [{ hari: "asc" }, { mulai: "asc" }],
        select: {
          id: true,
          hari: true,
          mulai: true,
          selesai: true,
          ruang: true,
        },
      },
    },
  });

  return classes
    .flatMap((classRow) =>
      classRow.schedules.map((schedule) =>
        mapSchedule(schedule, {
          id: classRow.id,
          nama: classRow.nama,
          courseId: classRow.courseId,
          course: classRow.course,
          lecturer: classRow.lecturer,
        }),
      ),
    )
    .sort(
      (a, b) =>
        a.hari - b.hari ||
        a.mulai.localeCompare(b.mulai) ||
        a.courseNama.localeCompare(b.courseNama),
    );
}

export async function getSchedulesForStudent(
  studentId: string,
  semester?: number,
): Promise<ClassScheduleRow[]> {
  const schedules = await prisma.classSchedule.findMany({
    where: {
      classSection: {
        enrollments: { some: { studentId } },
        ...(semester ? { course: { semester } } : {}),
      },
    },
    select: {
      id: true,
      hari: true,
      mulai: true,
      selesai: true,
      ruang: true,
      classSection: {
        select: {
          id: true,
          nama: true,
          courseId: true,
          course: { select: { kode: true, nama: true, sks: true, semester: true, prodi: true } },
          lecturer: { select: { nama: true } },
        },
      },
    },
  });

  return schedules
    .map((schedule) =>
      mapSchedule(schedule, {
        id: schedule.classSection.id,
        nama: schedule.classSection.nama,
        courseId: schedule.classSection.courseId,
        course: schedule.classSection.course,
        lecturer: schedule.classSection.lecturer,
      }),
    )
    .sort(
      (a, b) =>
        a.hari - b.hari ||
        a.mulai.localeCompare(b.mulai) ||
        a.courseNama.localeCompare(b.courseNama),
    );
}

export async function getAttendanceForStudent(
  studentId: string,
  semester?: number,
): Promise<StudentAttendanceRow[]> {
  const rows = await prisma.attendance.findMany({
    where: {
      studentId,
      ...(semester ? { classSection: { course: { semester } } } : {}),
    },
    orderBy: { tanggal: "desc" },
    select: {
      id: true,
      pertemuan: true,
      tanggal: true,
      status: true,
      catatan: true,
      classSection: {
        select: {
          id: true,
          nama: true,
          course: { select: { kode: true, nama: true, semester: true } },
          lecturer: { select: { nama: true } },
        },
      },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    classId: row.classSection.id,
    className: row.classSection.nama,
    courseKode: row.classSection.course.kode,
    courseNama: row.classSection.course.nama,
    semester: row.classSection.course.semester,
    pertemuan: row.pertemuan,
    tanggal: row.tanggal.toISOString(),
    status: row.status,
    catatan: row.catatan,
    lecturerNama: row.classSection.lecturer.nama,
  }));
}

export const ATTENDANCE_MEETING_COUNT = 13;

export async function getAttendanceGridForLecturer(
  lecturerId: string,
  classId: string,
): Promise<LecturerAttendanceData | null> {
  const classRow = await prisma.classSection.findFirst({
    where: { id: classId, lecturerId },
    select: {
      ...classSelect,
      enrollments: {
        orderBy: { student: { nama: "asc" } },
        select: {
          student: {
            select: { id: true, nim: true, nama: true },
          },
        },
      },
    },
  });

  if (!classRow) {
    return null;
  }

  const attendances = await prisma.attendance.findMany({
    where: { classId, pertemuan: { not: null } },
    orderBy: [{ pertemuan: "asc" }, { studentId: "asc" }],
    select: {
      studentId: true,
      pertemuan: true,
      tanggal: true,
      status: true,
      catatan: true,
    },
  });

  const meetingDates = new Map<number, Date>();
  for (const attendance of attendances) {
    if (attendance.pertemuan !== null && !meetingDates.has(attendance.pertemuan)) {
      meetingDates.set(attendance.pertemuan, attendance.tanggal);
    }
  }

  return {
    classRow: mapClass(classRow),
    meetings: Array.from({ length: ATTENDANCE_MEETING_COUNT }, (_, index) => {
      const pertemuan = index + 1;
      const tanggal = meetingDates.get(pertemuan);
      return {
        pertemuan,
        tanggal: tanggal?.toISOString() ?? null,
      };
    }),
    students: classRow.enrollments.map((enrollment) => enrollment.student),
    records: attendances.flatMap((attendance) =>
      attendance.pertemuan === null
        ? []
        : [
            {
              studentId: attendance.studentId,
              pertemuan: attendance.pertemuan,
              tanggal: attendance.tanggal.toISOString(),
              status: attendance.status,
              catatan: attendance.catatan,
            },
          ],
    ),
  };
}

export async function getAssignmentsForStudent(
  studentId: string,
  semester?: number,
): Promise<AssignmentRow[]> {
  const rows = await prisma.assignment.findMany({
    where: {
      classSection: {
        enrollments: { some: { studentId } },
        ...(semester ? { course: { semester } } : {}),
      },
    },
    orderBy: [{ deadline: "asc" }, { judul: "asc" }],
    select: {
      id: true,
      judul: true,
      deskripsi: true,
      deadline: true,
      createdAt: true,
      _count: {
        select: { submissions: { where: { submittedAt: { not: null } } } },
      },
      classSection: {
        select: {
          id: true,
          nama: true,
          course: { select: { kode: true, nama: true, semester: true } },
          _count: { select: { enrollments: true } },
        },
      },
      submissions: {
        where: { studentId },
        select: { submittedAt: true, nilai: true, catatan: true },
        take: 1,
      },
    },
  });

  return rows.map((row) => {
    const submission = row.submissions[0] ?? null;

    return {
      id: row.id,
      classId: row.classSection.id,
      className: row.classSection.nama,
      courseKode: row.classSection.course.kode,
      courseNama: row.classSection.course.nama,
      semester: row.classSection.course.semester,
      judul: row.judul,
      deskripsi: row.deskripsi,
      deadline: row.deadline.toISOString(),
      isLate: row.deadline.getTime() < Date.now(),
      createdAt: row.createdAt.toISOString(),
      submittedCount: row._count.submissions,
      totalStudents: row.classSection._count.enrollments,
      submission: submission
        ? {
            submittedAt: submission.submittedAt?.toISOString() ?? null,
            nilai: submission.nilai,
            catatan: submission.catatan,
          }
        : null,
    };
  });
}

export async function getAssignmentsForLecturer(
  lecturerId: string,
): Promise<AssignmentRow[]> {
  const rows = await prisma.assignment.findMany({
    where: { classSection: { lecturerId } },
    orderBy: [{ deadline: "asc" }, { judul: "asc" }],
    select: {
      id: true,
      judul: true,
      deskripsi: true,
      deadline: true,
      createdAt: true,
      _count: {
        select: { submissions: { where: { submittedAt: { not: null } } } },
      },
      classSection: {
        select: {
          id: true,
          nama: true,
          course: { select: { kode: true, nama: true, semester: true } },
          _count: { select: { enrollments: true } },
        },
      },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    classId: row.classSection.id,
    className: row.classSection.nama,
    courseKode: row.classSection.course.kode,
    courseNama: row.classSection.course.nama,
    semester: row.classSection.course.semester,
    judul: row.judul,
    deskripsi: row.deskripsi,
    deadline: row.deadline.toISOString(),
    isLate: row.deadline.getTime() < Date.now(),
    createdAt: row.createdAt.toISOString(),
    submittedCount: row._count.submissions,
    totalStudents: row.classSection._count.enrollments,
    submission: null,
  }));
}

export async function getInvoicesForStudent(
  studentId: string,
): Promise<StudentInvoiceRow[]> {
  const invoices = await prisma.financeInvoice.findMany({
    where: { studentId },
    orderBy: [{ jatuhTempo: "desc" }, { createdAt: "desc" }],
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
      student: { select: { nim: true, nama: true } },
      payments: {
        orderBy: { tanggalBayar: "desc" },
        select: {
          id: true,
          jumlah: true,
          metode: true,
          referensi: true,
          tanggalBayar: true,
        },
      },
    },
  });

  return invoices.map((invoice) => ({
    id: invoice.id,
    studentId: invoice.studentId,
    studentNim: invoice.student.nim,
    studentNama: invoice.student.nama,
    jenis: invoice.jenis,
    periode: invoice.periode,
    jumlah: invoice.jumlah,
    jatuhTempo: invoice.jatuhTempo.toISOString(),
    status: invoice.status,
    jumlahDibayar: invoice.jumlahDibayar,
    catatan: invoice.catatan,
    paymentCount: invoice.payments.length,
    createdAt: invoice.createdAt.toISOString(),
    updatedAt: invoice.updatedAt.toISOString(),
    payments: invoice.payments.map((payment) => ({
      id: payment.id,
      jumlah: payment.jumlah,
      metode: payment.metode,
      referensi: payment.referensi,
      tanggalBayar: payment.tanggalBayar.toISOString(),
    })),
  }));
}

export type StudentFinanceOverview = {
  fundingType: StudentFundingTypeValue;
  invoices: StudentInvoiceRow[];
};

/**
 * Data keuangan kanonik untuk halaman Mahasiswa dan Orang Tua.
 *
 * Flag beasiswa dibaca langsung dari tabel Student. Bila masih ada tagihan
 * lama yang belum terselesaikan, tampilan dinormalisasi menjadi lunas agar
 * sisa tagihan selalu Rp0 selama status beasiswa aktif.
 */
export async function getStudentFinanceOverview(
  studentId: string,
): Promise<StudentFinanceOverview> {
  const [student, invoices] = await Promise.all([
    prisma.student.findUnique({
      where: { id: studentId },
      select: { fundingType: true },
    }),
    getInvoicesForStudent(studentId),
  ]);

  const fundingType = student?.fundingType ?? "MANDIRI";

  if (fundingType !== "BEASISWA") {
    return { fundingType, invoices };
  }

  return {
    fundingType,
    invoices: invoices.map((invoice) => ({
      ...invoice,
      status: "PAID" as const,
      jumlahDibayar: invoice.jumlah,
      catatan: invoice.catatan?.includes(SCHOLARSHIP_WAIVER_NOTE)
        ? invoice.catatan
        : [invoice.catatan, SCHOLARSHIP_WAIVER_NOTE]
            .filter(Boolean)
            .join("\n"),
    })),
  };
}

export async function getImportantNotifications(
  studentId: string,
  options: { childId?: string } = {},
): Promise<ImportantNotification[]> {
  const now = new Date();
  const inSevenDays = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const since = new Date(now.getTime() - 45 * 24 * 60 * 60 * 1000);
  const childQuery = options.childId
    ? `anak=${encodeURIComponent(options.childId)}&`
    : "";

  const [assignments, invoices, behavior, attendance] = await Promise.all([
    prisma.assignment.findMany({
      where: {
        classSection: { enrollments: { some: { studentId } } },
        deadline: { lte: inSevenDays },
        submissions: { none: { studentId, submittedAt: { not: null } } },
      },
      orderBy: { deadline: "asc" },
      take: 5,
      select: {
        id: true,
        judul: true,
        deadline: true,
        classSection: {
          select: { course: { select: { nama: true, semester: true } } },
        },
      },
    }),
    prisma.financeInvoice.findMany({
      where: {
        studentId,
        status: { not: "PAID" },
        jatuhTempo: { lte: inSevenDays },
      },
      orderBy: { jatuhTempo: "asc" },
      take: 5,
      select: {
        id: true,
        jenis: true,
        periode: true,
        jumlah: true,
        jumlahDibayar: true,
        jatuhTempo: true,
      },
    }),
    prisma.behaviorLog.findMany({
      where: {
        studentId,
        kategori: "PELANGGARAN",
        tanggal: { gte: since },
      },
      orderBy: { tanggal: "desc" },
      take: 3,
      select: { id: true, tanggal: true, deskripsi: true },
    }),
    prisma.attendance.findMany({
      where: {
        studentId,
        status: "ALFA",
        tanggal: { gte: since },
      },
      orderBy: { tanggal: "desc" },
      take: 3,
      select: {
        id: true,
        tanggal: true,
        classSection: {
          select: { course: { select: { nama: true } }, nama: true },
        },
      },
    }),
  ]);

  const notifications: ImportantNotification[] = [];

  for (const assignment of assignments) {
    const late = assignment.deadline.getTime() < now.getTime();
    notifications.push({
      id: `task-${assignment.id}`,
      tone: late ? "danger" : "warning",
      title: late ? "Tugas belum dikumpulkan" : "Tugas mendekati deadline",
      description: `${assignment.judul} · ${assignment.classSection.course.nama}`,
      href: `/dashboard/ortu/tugas?${childQuery}semester=${assignment.classSection.course.semester}`,
      meta: assignment.deadline.toISOString(),
    });
  }

  for (const invoice of invoices) {
    const remaining = invoice.jumlah - invoice.jumlahDibayar;
    const late = invoice.jatuhTempo.getTime() < now.getTime();
    notifications.push({
      id: `invoice-${invoice.id}`,
      tone: late ? "danger" : "warning",
      title: late ? "Tagihan UKT melewati jatuh tempo" : "Tagihan UKT jatuh tempo",
      description: `${invoice.jenis} ${invoice.periode} · sisa Rp${remaining.toLocaleString("id-ID")}`,
      href: `/dashboard/ortu/keuangan?${childQuery}`,
      meta: invoice.jatuhTempo.toISOString(),
    });
  }

  for (const log of behavior) {
    notifications.push({
      id: `behavior-${log.id}`,
      tone: "danger",
      title: "Catatan perilaku perlu perhatian",
      description: log.deskripsi,
      href: `/dashboard/ortu/perilaku?${childQuery}`,
      meta: log.tanggal.toISOString(),
    });
  }

  for (const row of attendance) {
    notifications.push({
      id: `attendance-${row.id}`,
      tone: "danger",
      title: "Ketidakhadiran (alfa) terbaru",
      description: `${row.classSection.course.nama} · kelas ${row.classSection.nama}`,
      href: `/dashboard/ortu/absensi?${childQuery}`,
      meta: row.tanggal.toISOString(),
    });
  }

  return notifications.slice(0, 8);
}
