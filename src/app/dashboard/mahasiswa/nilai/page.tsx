import type { Metadata } from "next";
import { BookOpen, GraduationCap, Layers, TrendingUp } from "lucide-react";

import { GradeTable } from "@/components/academic/grade-table";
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
import { calculateGradeMetrics } from "@/lib/academic";
import { getGradesForStudent } from "@/lib/data/academic";
import { formatGradePoint, formatScore } from "@/lib/format";
import { getStudentPageContext } from "@/lib/page-context";

export const metadata: Metadata = {
  title: "Nilai & IPK",
};

export const instant = false;

export default async function MahasiswaGradesPage({
  searchParams,
}: {
  searchParams: Promise<{ semester?: string | string[] }>;
}) {
  const context = await getStudentPageContext(searchParams);

  if (context.state !== "ok") {
    return <StudentProfileMissing eyebrow="Mahasiswa · Nilai" />;
  }

  const { student, semester, semesters } = context;
  const grades = await getGradesForStudent(student.id);
  const metrics = calculateGradeMetrics(grades, semester);
  const semesterGrades = grades.filter((grade) => grade.semester === semester);
  const ipsPerSemester = semesters.map((option) => ({
    semester: option,
    ...calculateGradeMetrics(grades, option),
  }));

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Mahasiswa · Nilai"
        title="Nilai & IPK Anda."
        description="Pilih semester untuk melihat nilai, IPS, dan SKS semester. IPK dihitung kumulatif dari seluruh nilai dengan bobot SKS."
        action={
          <Badge variant="lime">
            <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
            {student.nim}
          </Badge>
        }
      />

      <SemesterFilter
        basePath="/dashboard/mahasiswa/nilai"
        semester={semester}
        semesters={semesters}
        activeSemester={student.semester}
        label="Semester nilai"
      />

      <section
        aria-label="Ringkasan nilai"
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
          icon={Layers}
          accent="cream"
          hint={`${metrics.courseCount} mata kuliah · skala 0–100`}
        />
        <StatCard
          label="Mata kuliah"
          value={semesterGrades.length}
          icon={GraduationCap}
          accent="white"
          hint={`Semester ${semester}`}
        />
      </section>

      <div className="grid gap-5 xl:grid-cols-[1.5fr_0.5fr]">
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle>Nilai Semester {semester}</CardTitle>
                <CardDescription>
                  Nilai huruf dan IPS dihitung dari bobot SKS tiap mata kuliah.
                </CardDescription>
              </div>
              <Badge variant="outline">{semesterGrades.length} nilai</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <GradeTable grades={semesterGrades} showLecturer />
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="text-lg">IPS per semester</CardTitle>
            <CardDescription>
              Ringkasan performa tiap semester 1–{semesters.length}.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {ipsPerSemester.map((row) => (
                <li
                  key={row.semester}
                  className="flex items-center justify-between gap-3 rounded-xl border-2 border-ink/15 bg-cream p-2.5"
                >
                  <span className="text-xs font-bold">
                    Semester {row.semester}
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="text-sm font-bold">
                      {formatGradePoint(row.ips)}
                    </span>
                    <Badge variant="white">{row.semesterSks} SKS</Badge>
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
