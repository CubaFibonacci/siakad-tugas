import type { Metadata } from "next";
import { CalendarCheck2, CheckCircle2, Clock, XCircle } from "lucide-react";

import {
  AttendanceTable,
  attendanceSummary,
} from "@/components/academic/attendance-table";
import { SemesterFilter } from "@/components/academic/semester-filter";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { StudentProfileMissing } from "@/components/mahasiswa/student-profile-missing";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getAttendanceForStudent } from "@/lib/data/learning";
import { getStudentPageContext } from "@/lib/page-context";

export const metadata: Metadata = {
  title: "Absensi",
};

export const instant = false;

export default async function MahasiswaAttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ semester?: string | string[] }>;
}) {
  const context = await getStudentPageContext(searchParams);

  if (context.state !== "ok") {
    return <StudentProfileMissing eyebrow="Mahasiswa · Absensi" />;
  }

  const { student, semester, semesters } = context;
  const rows = await getAttendanceForStudent(student.id, semester);
  const summary = attendanceSummary(rows);
  const percentage =
    summary.total > 0
      ? Math.round((summary.HADIR / summary.total) * 100)
      : null;

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Mahasiswa · Absensi"
        title="Rekap absensi Anda."
        description="Riwayat kehadiran per mata kuliah pada semester yang dipilih. Status alfa perlu perhatian khusus."
        action={
          <Badge variant={summary.ALFA > 0 ? "danger" : "lime"}>
            <CalendarCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
            {summary.total} pertemuan
          </Badge>
        }
      />

      <SemesterFilter
        basePath="/dashboard/mahasiswa/absensi"
        semester={semester}
        semesters={semesters}
        activeSemester={student.semester}
        label="Semester absensi"
      />

      <section
        aria-label="Ringkasan absensi"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label="Hadir"
          value={summary.HADIR}
          icon={CheckCircle2}
          accent="lime"
          hint={
            percentage === null
              ? "Belum ada data"
              : `${percentage}% dari total pertemuan`
          }
        />
        <StatCard
          label="Sakit / izin"
          value={summary.SAKIT + summary.IZIN}
          icon={Clock}
          accent="purple"
          hint={`${summary.SAKIT} sakit · ${summary.IZIN} izin`}
        />
        <StatCard
          label="Alfa"
          value={summary.ALFA}
          icon={XCircle}
          accent={summary.ALFA > 0 ? "orange" : "cream"}
          hint="Tanpa keterangan"
        />
        <StatCard
          label="Total pertemuan"
          value={summary.total}
          icon={CalendarCheck2}
          accent="white"
          hint={`Semester ${semester}`}
        />
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Riwayat absensi</CardTitle>
          <CardDescription>
            Hanya memuat absensi milik akun Anda pada semester {semester}.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AttendanceTable rows={rows} />
        </CardContent>
      </Card>
    </div>
  );
}
