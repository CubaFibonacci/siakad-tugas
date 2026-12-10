import type { Metadata } from "next";
import { CheckCircle2, Clock, NotebookPen } from "lucide-react";

import { SemesterFilter } from "@/components/academic/semester-filter";
import { TaskList } from "@/components/academic/task-list";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { StudentProfileMissing } from "@/components/mahasiswa/student-profile-missing";
import { Badge } from "@/components/ui/badge";
import { getAssignmentsForStudent } from "@/lib/data/learning";
import { getStudentPageContext } from "@/lib/page-context";

export const metadata: Metadata = {
  title: "Tugas",
};

export const instant = false;

export default async function MahasiswaAssignmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ semester?: string | string[] }>;
}) {
  const context = await getStudentPageContext(searchParams);

  if (context.state !== "ok") {
    return <StudentProfileMissing eyebrow="Mahasiswa · Tugas" />;
  }

  const params = await searchParams;
  const rawSemester = Array.isArray(params.semester)
    ? params.semester[0]
    : params.semester;
  const showAllSemesters = !rawSemester || rawSemester === "all";

  const { student, semester, semesters } = context;
  const assignments = await getAssignmentsForStudent(
    student.id,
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
        eyebrow="Mahasiswa · Tugas"
        title="Tugas kuliah Anda."
        description="Seluruh tugas dari kelas yang Anda ikuti, lengkap dengan status pengumpulan, deadline, dan nilai."
        action={
          <Badge variant={late > 0 ? "danger" : "lime"}>
            <NotebookPen className="h-3.5 w-3.5" aria-hidden="true" />
            {assignments.length} tugas
          </Badge>
        }
      />

      <SemesterFilter
        basePath="/dashboard/mahasiswa/tugas"
        semester={submissionSemester}
        semesters={semesters}
        activeSemester={student.semester}
        allowAll
        label="Semester tugas"
      />

      <section
        aria-label="Ringkasan tugas"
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

      <TaskList assignments={assignments} canSubmit />
    </div>
  );
}
