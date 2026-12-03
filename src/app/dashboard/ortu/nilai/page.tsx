import type { Metadata } from "next";
import Link from "next/link";
import {
  BookOpen,
  GraduationCap,
  LockKeyhole,
  ShieldAlert,
  Users,
} from "lucide-react";

import { GradeTable } from "@/components/academic/grade-table";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { OrtuChildNav } from "@/components/ortu/ortu-child-nav";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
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
import { resolveOrtuChild } from "@/lib/data/ortu";
import { formatScore } from "@/lib/format";

export const metadata: Metadata = {
  title: "Nilai Anak",
};

export const instant = false;

export default async function OrtuGradesPage({
  searchParams,
}: {
  searchParams: Promise<{ anak?: string | string[] }>;
}) {
  const user = await requireRole("ORTU");

  if (!user.parentId) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Orang tua · Nilai"
          title="Profil orang tua tidak ditemukan."
          description="Akun ini belum memiliki profil Parent."
        />
        <Alert variant="error">
          Hubungi Admin untuk melengkapi profil dan tautan anak.
        </Alert>
      </div>
    );
  }

  const params = await searchParams;
  const requested =
    typeof params.anak === "string" ? params.anak.trim() : undefined;

  const resolution = await resolveOrtuChild(
    user.parentId,
    user.id,
    requested || undefined,
  );

  if (resolution.children.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Orang tua · Nilai"
          title="Belum ada anak tertaut."
          description="Akses hanya diberikan setelah Admin menautkan akun ini ke mahasiswa."
        />
        <Alert variant="info">
          Hubungi Admin untuk melakukan penautan. Penautan tidak dapat
          dilakukan sendiri dari akun orang tua.
        </Alert>
      </div>
    );
  }

  if (resolution.denied || !resolution.selected) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Orang tua · Nilai"
          title="Akses ke mahasiswa ini ditolak."
          description="Parameter anak pada URL tidak cocok dengan relasi ParentStudent yang terverifikasi untuk akun Anda."
          action={<Badge variant="danger">403</Badge>}
        />

        <Card className="border-ink bg-red-100">
          <CardHeader>
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              <CardTitle>Permintaan tidak diteruskan.</CardTitle>
            </div>
            <CardDescription>
              Server memverifikasi relasi sebelum mengambil data. Mengganti
              parameter URL tidak membuka akses ke mahasiswa lain.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/dashboard/ortu/nilai"
              className={buttonStyles({ variant: "primary" })}
            >
              Kembali ke anak yang tertaut
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const selected = resolution.selected;
  const grades = await getGradesForStudent(selected.id);
  const average = averageScore(grades.map((grade) => grade.nilaiAngka));
  const semesterCount = new Set(grades.map((grade) => grade.semester)).size;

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
        students={resolution.children}
        activeId={selected.id}
        basePath="/dashboard/ortu/nilai"
      />

      <section
        aria-label="Ringkasan nilai anak"
        className="grid gap-4 sm:grid-cols-3"
      >
        <StatCard
          label="Mata kuliah bernilai"
          value={grades.length}
          icon={BookOpen}
          accent="purple"
          hint={`${selected.nim} · ${selected.prodi}`}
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
          icon={Users}
          accent="cream"
          hint={`Semester aktif ${selected.semester}`}
        />
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Transkrip nilai</CardTitle>
          <CardDescription>
            {selected.prodi} · Semester {selected.semester}. Nilai huruf
            dihitung otomatis oleh server.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <GradeTable grades={grades} />
        </CardContent>
      </Card>
    </div>
  );
}
