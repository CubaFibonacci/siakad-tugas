import type { Metadata } from "next";
import { BookOpen, GraduationCap, ShieldCheck, Sparkles } from "lucide-react";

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
import { getAdminAcademicOverview } from "@/lib/data/admin";
import { formatScore } from "@/lib/format";

export const metadata: Metadata = {
  title: "Akademik Admin",
};

export const instant = false;

export default async function AdminAcademicPage() {
  await requireRole("ADMIN");
  const students = await getAdminAcademicOverview();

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

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Admin · Akademik"
        title="Pantau data akademik."
        description="Ringkasan nilai dan catatan perilaku seluruh mahasiswa. NIK hanya ditampilkan di area Admin dan tidak pernah dikirim ke endpoint publik."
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
          label="Nilai tercatat"
          value={totalGrades}
          icon={BookOpen}
          accent="lime"
          hint="Seluruh dosen"
        />
        <StatCard
          label="Catatan perilaku"
          value={totalBehavior}
          icon={Sparkles}
          accent="cream"
          hint="Seluruh dosen"
        />
        <StatCard
          label="Punya akses ortu"
          value={linkedStudents}
          icon={ShieldCheck}
          accent="white"
          hint="Mahasiswa tertaut"
        />
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Rekap per mahasiswa</CardTitle>
          <CardDescription>
            Rata-rata dihitung dari seluruh nilai angka yang tercatat. NIK
            sensitif hanya tersedia untuk Admin.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table aria-label="Rekap akademik mahasiswa">
            <thead>
              <tr>
                <Th>Mahasiswa</Th>
                <Th>NIK</Th>
                <Th>Prodi</Th>
                <Th>Smt</Th>
                <Th>Nilai</Th>
                <Th>Rata-rata</Th>
                <Th>Perilaku</Th>
                <Th>Akses ortu</Th>
              </tr>
            </thead>
            <tbody>
              {students.length === 0 ? (
                <TableEmpty colSpan={8}>
                  Belum ada profil mahasiswa di database.
                </TableEmpty>
              ) : (
                students.map((student) => (
                  <tr key={student.id} className="hover:bg-cream/60">
                    <Td>
                      <p className="text-sm font-bold">{student.nama}</p>
                      <p className="font-mono text-[11px] text-ink/45">
                        {student.nim}
                      </p>
                    </Td>
                    <Td className="font-mono text-xs">{student.nik}</Td>
                    <Td className="text-xs">{student.prodi}</Td>
                    <Td className="text-xs font-bold">{student.semester}</Td>
                    <Td className="text-xs font-bold">{student.gradeCount}</Td>
                    <Td className="text-sm font-bold">
                      {formatScore(student.averageScore)}
                    </Td>
                    <Td className="text-xs font-bold">{student.behaviorCount}</Td>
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
