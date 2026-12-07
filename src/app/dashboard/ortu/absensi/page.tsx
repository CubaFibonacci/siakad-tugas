import type { Metadata } from "next";
import { CalendarCheck2, CheckCircle2, Clock, XCircle } from "lucide-react";

import {
  AttendanceTable,
  attendanceSummary,
} from "@/components/academic/attendance-table";
import { SemesterFilter } from "@/components/academic/semester-filter";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { OrtuAccessState } from "@/components/ortu/ortu-access-state";
import { OrtuChildNav } from "@/components/ortu/ortu-child-nav";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getAttendanceForStudent } from "@/lib/data/learning";
import { getOrtuPageContext } from "@/lib/page-context";

export const metadata: Metadata = {
  title: "Absensi Anak",
};

export const instant = false;

export default async function OrtuAttendancePage({
  searchParams,
}: {
  searchParams: Promise<{
    anak?: string | string[];
    semester?: string | string[];
  }>;
}) {
  const context = await getOrtuPageContext(searchParams);

  if (context.state !== "ok") {
    return (
      <OrtuAccessState state={context.state} eyebrow="Orang tua · Absensi" />
    );
  }

  const { selected, semester, semesters, children } = context;
  const rows = await getAttendanceForStudent(selected.id, semester);
  const summary = attendanceSummary(rows);

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Orang tua · Absensi"
        title={`Absensi ${selected.nama}.`}
        description="Riwayat kehadiran anak pada semester yang dipilih. Status alfa ditampilkan terpisah agar mudah dipantau."
        action={
          <Badge variant={summary.ALFA > 0 ? "danger" : "lime"}>
            <CalendarCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
            {summary.total} pertemuan
          </Badge>
        }
      />

      <OrtuChildNav
        students={children}
        activeId={selected.id}
        basePath="/dashboard/ortu/absensi"
      />

      <SemesterFilter
        basePath="/dashboard/ortu/absensi"
        semester={semester}
        semesters={semesters}
        activeSemester={selected.semester}
        extraQuery={{ anak: selected.id }}
        label="Semester absensi"
      />

      <section
        aria-label="Ringkasan absensi anak"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label="Hadir"
          value={summary.HADIR}
          icon={CheckCircle2}
          accent="lime"
          hint="Pertemuan semester ini"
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
            Hanya memuat data anak yang terverifikasi melalui ParentStudent.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AttendanceTable rows={rows} />
        </CardContent>
      </Card>
    </div>
  );
}
