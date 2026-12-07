import type { Metadata } from "next";
import { BookOpen, Clock, Layers } from "lucide-react";

import { ScheduleList } from "@/components/academic/schedule-list";
import { SemesterFilter } from "@/components/academic/semester-filter";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { OrtuAccessState } from "@/components/ortu/ortu-access-state";
import { OrtuChildNav } from "@/components/ortu/ortu-child-nav";
import { Badge } from "@/components/ui/badge";
import { getSchedulesForStudent } from "@/lib/data/learning";
import { getOrtuPageContext } from "@/lib/page-context";

export const metadata: Metadata = {
  title: "Jadwal Anak",
};

export const instant = false;

export default async function OrtuSchedulePage({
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
      <OrtuAccessState state={context.state} eyebrow="Orang tua · Jadwal" />
    );
  }

  const { selected, semester, semesters, children } = context;
  const schedules = await getSchedulesForStudent(selected.id, semester);
  const totalSks = schedules.reduce(
    (total, schedule) => total + schedule.sks,
    0,
  );
  const dayCount = new Set(schedules.map((schedule) => schedule.hari)).size;

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Orang tua · Jadwal"
        title={`Jadwal ${selected.nama}.`}
        description="Jadwal kuliah mingguan pada semester yang dipilih, hanya untuk anak yang tertaut."
        action={
          <Badge variant="purple">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {schedules.length} sesi
          </Badge>
        }
      />

      <OrtuChildNav
        students={children}
        activeId={selected.id}
        basePath="/dashboard/ortu/jadwal"
      />

      <SemesterFilter
        basePath="/dashboard/ortu/jadwal"
        semester={semester}
        semesters={semesters}
        activeSemester={selected.semester}
        extraQuery={{ anak: selected.id }}
        label="Semester jadwal"
      />

      <section
        aria-label="Ringkasan jadwal anak"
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
