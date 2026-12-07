import type { Metadata } from "next";
import {
  BookOpen,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";

import { SemesterFilter } from "@/components/academic/semester-filter";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Table, TableEmpty, Td, Th } from "@/components/ui/table";
import { requireRole } from "@/lib/auth/session";
import {
  getAdminAcademicOverview,
  getAdminActiveSemester,
} from "@/lib/data/admin";
import { formatGradePoint, formatScore } from "@/lib/format";
import {
  parseSemesterParam,
  semesterOptionsFor,
} from "@/lib/semester";

export const metadata: Metadata = {
  title: "Akademik Admin",
};

export const instant = false;

export default async function AdminAcademicPage({
  searchParams,
}: {
  searchParams: Promise<{ semester?: string | string[] }>;
}) {
  await requireRole("ADMIN");

  const params = await searchParams;
  const activeSemester = await getAdminActiveSemester();
  const semester = parseSemesterParam(params.semester, activeSemester);
  const students = await getAdminAcademicOverview(semester);
  const semesters = semesterOptionsFor(activeSemester);

  const totalGrades = students.reduce(
    (total, student) => total + student.gradeCount,
    0,
  );
  const totalBehavior = students.reduce(
    (total, student) => total + student.behaviorCount,
    0,
  );
  const linkedStudents = students.filter(
    (student) => student.parents.length > 0,
  ).length;
  const ipkValues = students
    .map((student) => student.ipk)
    .filter((value): value is number => value !== null);
  const averageIpk =
    ipkValues.length > 0
      ? ipkValues.reduce((total, value) => total + value, 0) /
        ipkValues.length
      : null;
  const studentsWithIps = students.filter(
    (student) => student.ips !== null,
  );

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Admin · Akademik"
        title="Pantau data akademik."
        description="Rekap NIM, NIK, IPK, IPS, dan rata-rata nilai per semester. NIK hanya ditampilkan di area Admin dan tidak pernah dikirim ke endpoint publik."
        action={<Badge variant="dark">Read-only overview</Badge>}
      />

      <section
        aria-label="Ringkasan akademik"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label="Mahasiswa"
          value={students.length}
          icon={GraduationCap}
          accent="purple"
          hint="Total profil"
        />
        <StatCard
          label="IPK rata-rata"
          value={formatGradePoint(averageIpk)}
          icon={TrendingUp}
          accent="lime"
          hint="Kumulatif seluruh semester"
        />
        <StatCard
          label={`IPS Semester ${semester}`}
          value={
            studentsWithIps.length > 0
              ? formatGradePoint(
                  studentsWithIps.reduce(
                    (total, student) => total + (student.ips ?? 0),
                    0,
                  ) / studentsWithIps.length,
                )
              : "—"
          }
          icon={BookOpen}
          accent="cream"
          hint={`${totalGrades} nilai tercatat · skala 4,00`}
        />
        <StatCard
          label="Catatan perilaku"
          value={totalBehavior}
          icon={Sparkles}
          accent="white"
          hint={`${linkedStudents} mahasiswa punya akses ortu`}
        />
      </section>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <CardTitle>Rekap per mahasiswa</CardTitle>
              <CardDescription className="max-w-3xl">
                IPS memakai bobot SKS pada semester yang dipilih. IPK memakai
                seluruh nilai kumulatif. Rata-rata nilai angka dihitung
                eksplisit dari seluruh mata kuliah bernilai pada semester aktif
                — bukan dari IPK. NIK sensitif hanya tersedia untuk Admin.
              </CardDescription>
            </div>
            <SemesterFilter
              basePath="/dashboard/admin/akademik"
              semester={semester}
              semesters={semesters}
              activeSemester={activeSemester}
              label="Semester akademik"
            />
          </div>
        </CardHeader>
        <CardContent>
          <div className="mb-3 flex flex-wrap items-center gap-2 text-[11px] text-ink/55">
            <Badge variant="outline" className="normal-case">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              Sumber: nilai akhir & SKS tiap mata kuliah
            </Badge>
            <span>
              Rata-rata semester {semester}: jumlah nilai angka ÷ jumlah mata
              kuliah bernilai.
            </span>
          </div>

          <Table aria-label="Rekap akademik mahasiswa">
            <thead>
              <tr>
                <Th>Mahasiswa</Th>
                <Th>NIM</Th>
                <Th>NIK</Th>
                <Th>Prodi</Th>
                <Th>Smt</Th>
                <Th>IPK</Th>
                <Th>IPS</Th>
                <Th>Rata-rata</Th>
                <Th>SKS</Th>
                <Th>Perilaku</Th>
                <Th>Akses ortu</Th>
              </tr>
            </thead>
            <tbody>
              {students.length === 0 ? (
                <TableEmpty colSpan={11}>
                  Belum ada profil mahasiswa di database.
                </TableEmpty>
              ) : (
                students.map((student) => (
                  <tr key={student.id} className="hover:bg-cream/60">
                    <Td>
                      <p className="text-sm font-bold">{student.nama}</p>
                      <p className="text-[11px] text-ink/45">
                        Semester aktif {student.semester}
                      </p>
                    </Td>
                    <Td className="font-mono text-xs">{student.nim}</Td>
                    <Td className="font-mono text-xs">{student.nik}</Td>
                    <Td className="text-xs">{student.prodi}</Td>
                    <Td className="text-xs font-bold">{student.semester}</Td>
                    <Td className="text-sm font-bold">
                      {formatGradePoint(student.ipk)}
                    </Td>
                    <Td className="text-sm font-bold">
                      {formatGradePoint(student.ips)}
                    </Td>
                    <Td>
                      <span
                        className="cursor-help text-sm font-bold underline decoration-dotted decoration-ink/40 underline-offset-4"
                        title={`Rata-rata nilai angka dari ${student.gradeCount} mata kuliah pada semester yang dipilih. IPS berbeda karena memakai bobot SKS.`}
                      >
                        {formatScore(student.averageScore)}
                      </span>
                    </Td>
                    <Td className="text-xs">
                      {student.semesterSks}/{student.totalSks}
                    </Td>
                    <Td className="text-xs font-bold">
                      {student.behaviorCount}
                    </Td>
                    <Td>
                      {student.parents.length === 0 ? (
                        <span className="text-xs text-ink/40">—</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {student.parents.map((parent) => (
                            <Badge key={parent.id} variant="lime">
                              {parent.nama}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
