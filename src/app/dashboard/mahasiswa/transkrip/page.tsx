import type { Metadata } from "next";
import { BookOpen, GraduationCap, LockKeyhole, Sparkles } from "lucide-react";

import { GradeTable } from "@/components/academic/grade-table";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { averageScore } from "@/lib/academic";
import { requireRole } from "@/lib/auth/session";
import { getGradesForStudent } from "@/lib/data/academic";
import { formatScore } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Transkrip Nilai",
};

export const instant = false;

export default async function MahasiswaTranscriptPage() {
  const user = await requireRole("MAHASISWA");

  const student = await prisma.student.findUnique({
    where: { userId: user.id },
    select: {
      id: true,
      nim: true,
      nama: true,
      prodi: true,
      semester: true,
    },
  });

  if (!student) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Mahasiswa · Transkrip"
          title="Profil mahasiswa tidak ditemukan."
          description="Akun ini belum memiliki profil Student."
        />
        <Alert variant="error">
          Hubungi Admin untuk melengkapi profil mahasiswa.
        </Alert>
      </div>
    );
  }

  const grades = await getGradesForStudent(student.id);
  const average = averageScore(grades.map((grade) => grade.nilaiAngka));
  const semesterCount = new Set(grades.map((grade) => grade.semester)).size;

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Mahasiswa · Transkrip"
        title="Transkrip nilai Anda."
        description={`Data untuk ${student.nama} (${student.nim}). Nilai diambil dari sesi login Anda — tidak ada parameter URL yang dapat mengubah cakupan data.`}
        action={
          <Badge variant="purple">
            <LockKeyhole className="h-3.5 w-3.5" aria-hidden="true" />
            Read-only
          </Badge>
        }
      />

      <section
        aria-label="Ringkasan transkrip"
        className="grid gap-4 sm:grid-cols-3"
      >
        <StatCard
          label="Mata kuliah bernilai"
          value={grades.length}
          icon={BookOpen}
          accent="purple"
          hint="Seluruh semester"
        />
        <StatCard
          label="Rata-rata nilai"
          value={formatScore(average)}
          icon={GraduationCap}
          accent="lime"
          hint="Skala 0–100"
        />
        <StatCard
          label="Semester tercatat"
          value={semesterCount}
          icon={Sparkles}
          accent="cream"
          hint={`Semester aktif ${student.semester}`}
        />
      </section>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Daftar nilai</CardTitle>
              <CardDescription>
                {student.prodi} · Semester {student.semester}. Nilai huruf
                dihitung otomatis oleh server.
              </CardDescription>
            </div>
            <Badge variant="lime">Terverifikasi</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <GradeTable grades={grades} />
        </CardContent>
      </Card>
    </div>
  );
}
