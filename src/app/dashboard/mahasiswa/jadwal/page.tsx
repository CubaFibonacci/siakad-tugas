import type { Metadata } from "next";
import { BookOpen, Clock, Layers } from "lucide-react";

import { ScheduleList } from "@/components/academic/schedule-list";
import { SemesterFilter } from "@/components/academic/semester-filter";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { StudentProfileMissing } from "@/components/mahasiswa/student-profile-missing";
import { Badge } from "@/components/ui/badge";
import { getSchedulesForStudent } from "@/lib/data/learning";
import { getStudentPageContext } from "@/lib/page-context";

export const metadata: Metadata = {
  title: "Jadwal Kuliah",
};

export const instant = false;

export default async function MahasiswaSchedulePage({
  searchParams,
}: {
  searchParams: Promise<{ semester?: string | string[] }>;
}) {
  const context = await getStudentPageContext(searchParams);

  if (context.state !== "ok") {
    return <StudentProfileMissing eyebrow="Mahasiswa · Jadwal" />;
  }

  const { student, semester, semesters } = context;
  const schedules = await getSchedulesForStudent(student.id, semester);
  const totalSks = schedules.reduce(
    (total, schedule) => total + schedule.sks,
    0,
  );
  const dayCount = new Set(schedules.map((schedule) => schedule.hari)).size;

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Mahasiswa · Jadwal"
        title="Jadwal kuliah."
        description="Jadwal mingguan dari kelas yang Anda ikuti pada semester yang dipilih."
        action={
          <Badge variant="purple">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {schedules.length} sesi
          </Badge>
        }
      />

      <SemesterFilter
        basePath="/dashboard/mahasiswa/jadwal"
        semester={semester}
        semesters={semesters}
        activeSemester={student.semester}
        label="Semester jadwal"
      />

      <section
        aria-label="Ringkasan jadwal"
        className="grid gap-4 sm:grid-cols-3"
      >
        <StatCard
          label="Sesi kuliah"
          value={schedules.length}
          icon={Clock}
          accent="purple"
          hint={`Semester ${semester}`}
        />
        <StatCard
          label="Total SKS"
          value={totalSks}
          icon={Layers}
          accent="lime"
          hint="Akumulasi jadwal"
        />
        <StatCard
          label="Hari kuliah"
          value={dayCount}
          icon={BookOpen}
          accent="cream"
          hint="Hari dengan jadwal"
        />
      </section>

      <ScheduleList schedules={schedules} />
    </div>
  );
}
