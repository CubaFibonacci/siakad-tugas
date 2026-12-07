import type { Metadata } from "next";
import { BookOpen, LockKeyhole, TrendingUp } from "lucide-react";

import { GradeTable } from "@/components/academic/grade-table";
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
import { calculateGradeMetrics } from "@/lib/academic";
import { getGradesForStudent } from "@/lib/data/academic";
import { formatGradePoint, formatScore } from "@/lib/format";
import { getOrtuPageContext } from "@/lib/page-context";

export const metadata: Metadata = {
  title: "Nilai Anak",
};

export const instant = false;

export default async function OrtuGradesPage({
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
      <OrtuAccessState state={context.state} eyebrow="Orang tua · Nilai" />
    );
  }

  const { selected, semester, semesters, children } = context;
  const grades = await getGradesForStudent(selected.id);
  const metrics = calculateGradeMetrics(grades, semester);
  const semesterGrades = grades.filter(
    (grade) => grade.semester === semester,
  );

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Orang tua · Nilai"
        title={`Nilai ${selected.nama}.`}
        description="Akses baca saja ke nilai anak yang terhubung melalui relasi ParentStudent. Setiap permintaan diverifikasi ulang di server."
        action={
          <Badge variant="lime">
            <LockKeyhole className="h-3.5 w-3.5" aria-hidden="true" />
            Read-only
          </Badge>
        }
      />

      <OrtuChildNav
        students={children}
        activeId={selected.id}
        basePath="/dashboard/ortu/nilai"
      />

      <SemesterFilter
        basePath="/dashboard/ortu/nilai"
        semester={semester}
        semesters={semesters}
        activeSemester={selected.semester}
        extraQuery={{ anak: selected.id }}
        label="Semester nilai"
      />

      <section
        aria-label="Ringkasan nilai anak"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label="IPK"
          value={formatGradePoint(metrics.ipk)}
          icon={TrendingUp}
          accent="purple"
          hint={`Kumulatif ${metrics.totalSks} SKS`}
        />
        <StatCard
          label={`IPS Semester ${semester}`}
          value={formatGradePoint(metrics.ips)}
          icon={BookOpen}
          accent="lime"
          hint={`${metrics.semesterSks} SKS semester ini`}
        />
        <StatCard
          label="Rata-rata nilai"
          value={formatScore(metrics.averageScore)}
          icon={BookOpen}
          accent="cream"
          hint={`${metrics.courseCount} mata kuliah`}
        />
        <StatCard
          label="NIM"
          value={selected.nim}
          icon={LockKeyhole}
          accent="white"
          hint={`${selected.prodi} · Semester ${selected.semester}`}
        />
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Nilai Semester {semester}</CardTitle>
          <CardDescription>
            {selected.prodi} · {semesterGrades.length} mata kuliah bernilai.
            Nilai huruf dihitung otomatis oleh server.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <GradeTable grades={semesterGrades} showLecturer />
        </CardContent>
      </Card>
    </div>
  );
}
