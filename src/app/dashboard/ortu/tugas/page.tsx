import type { Metadata } from "next";
import { CheckCircle2, Clock, NotebookPen } from "lucide-react";

import { SemesterFilter } from "@/components/academic/semester-filter";
import { TaskList } from "@/components/academic/task-list";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { OrtuAccessState } from "@/components/ortu/ortu-access-state";
import { OrtuChildNav } from "@/components/ortu/ortu-child-nav";
import { Badge } from "@/components/ui/badge";
import { getAssignmentsForStudent } from "@/lib/data/learning";
import { getOrtuPageContext } from "@/lib/page-context";

export const metadata: Metadata = {
  title: "Tugas Anak",
};

export const instant = false;

export default async function OrtuAssignmentsPage({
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
      <OrtuAccessState state={context.state} eyebrow="Orang tua · Tugas" />
    );
  }

  const params = await searchParams;
  const rawSemester = Array.isArray(params.semester)
    ? params.semester[0]
    : params.semester;
  const showAllSemesters = !rawSemester || rawSemester === "all";

  const { selected, semester, semesters, children } = context;
  const assignments = await getAssignmentsForStudent(
    selected.id,
    showAllSemesters ? undefined : semester,
  );
  const submissionSemester = showAllSemesters ? "all" : semester;
  const submitted = assignments.filter(
    (assignment) => assignment.submission?.submittedAt,
  ).length;
  const late = assignments.filter(
    (assignment) => !assignment.submission?.submittedAt && assignment.isLate,
  ).length;

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Orang tua · Tugas"
        title={`Tugas ${selected.nama}.`}
        description="Pantau seluruh tugas dari kelas yang diikuti anak, termasuk yang belum dikumpulkan dan yang sudah lewat deadline."
        action={
          <Badge variant={late > 0 ? "danger" : "lime"}>
            <NotebookPen className="h-3.5 w-3.5" aria-hidden="true" />
            {assignments.length} tugas
          </Badge>
        }
      />

      <OrtuChildNav
        students={children}
        activeId={selected.id}
        basePath="/dashboard/ortu/tugas"
      />

      <SemesterFilter
        basePath="/dashboard/ortu/tugas"
        semester={submissionSemester}
        semesters={semesters}
        activeSemester={selected.semester}
        extraQuery={{ anak: selected.id }}
        allowAll
        label="Semester tugas"
      />

      <section
        aria-label="Ringkasan tugas anak"
        className="grid gap-4 sm:grid-cols-3"
      >
        <StatCard
          label={showAllSemesters ? "Tugas semua semester" : "Tugas semester ini"}
          value={assignments.length}
          icon={NotebookPen}
          accent="purple"
          hint={
            showAllSemesters ? "Semua kelas yang diikuti" : `Semester ${semester}`
          }
        />
        <StatCard
          label="Sudah dikumpulkan"
          value={submitted}
          icon={CheckCircle2}
          accent="lime"
          hint={`${assignments.length - submitted} belum dikumpulkan`}
        />
        <StatCard
          label="Lewat deadline"
          value={late}
          icon={Clock}
          accent={late > 0 ? "orange" : "cream"}
          hint="Belum dikumpulkan & melewati deadline"
        />
      </section>

      <TaskList assignments={assignments} />
    </div>
  );
}
