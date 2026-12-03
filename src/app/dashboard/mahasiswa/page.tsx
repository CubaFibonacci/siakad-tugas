import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Eye,
  GraduationCap,
  IdCard,
  LockKeyhole,
  Sparkles,
} from "lucide-react";

import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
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
import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Dashboard Mahasiswa",
};

export const instant = false;

export default async function MahasiswaDashboardPage() {
  const user = await requireRole("MAHASISWA");

  const student = await prisma.student.findUnique({
    where: { userId: user.id },
    select: {
      id: true,
      nim: true,
      nik: true,
      nama: true,
      prodi: true,
      semester: true,
      _count: { select: { grades: true, behaviorLogs: true } },
    },
  });

  if (!student) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Mahasiswa workspace"
          title="Profil mahasiswa tidak ditemukan."
          description="Akun ini memiliki role MAHASISWA, tetapi belum memiliki profil Student."
        />
        <Alert variant="error">
          Hubungi Admin untuk melengkapi profil mahasiswa sebelum menggunakan
          dashboard.
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Mahasiswa workspace"
        title={`Halo, ${student.nama}.`}
        description="Ini ringkasan identitas akademik Anda. Semua data diambil berdasarkan sesi login, bukan parameter URL."
        action={<Badge variant="purple">Read-only</Badge>}
      />

      <section
        aria-label="Ringkasan data mahasiswa"
        className="grid gap-4 sm:grid-cols-3"
      >
        <StatCard
          label="Nilai tercatat"
          value={student._count.grades}
          icon={BookOpen}
          accent="purple"
          hint="Buka halaman transkrip"
        />
        <StatCard
          label="Catatan perilaku"
          value={student._count.behaviorLogs}
          icon={Sparkles}
          accent="lime"
          hint="Hanya dapat dibaca"
        />
        <StatCard
          label="Semester aktif"
          value={student.semester}
          icon={GraduationCap}
          accent="cream"
          hint="Data akademik"
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Card className="overflow-hidden">
          <div className="flex items-center gap-3 border-b-2 border-ink bg-brand/40 p-5 sm:p-6">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-ink bg-white font-display text-lg shadow-brutal-sm">
              {student.nama.charAt(0).toUpperCase()}
            </span>
            <div>
              <p className="text-[10px] font-bold tracking-[0.2em] text-ink/45 uppercase">
                Profil mahasiswa
              </p>
              <h2 className="font-display text-2xl leading-tight">
                {student.nama}
              </h2>
              <p className="text-xs font-medium text-ink/60">
                {student.prodi}
              </p>
            </div>
          </div>

          <CardContent className="pt-5 sm:pt-5">
            <dl className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border-2 border-ink bg-cream p-3.5 shadow-brutal-sm">
                <dt className="flex items-center gap-1.5 text-[10px] font-bold tracking-wide text-ink/45 uppercase">
                  <IdCard className="h-3.5 w-3.5" aria-hidden="true" />
                  NIM
                </dt>
                <dd className="mt-1.5 font-mono text-sm font-bold">
                  {student.nim}
                </dd>
              </div>
              <div className="rounded-xl border-2 border-ink bg-cream p-3.5 shadow-brutal-sm">
                <dt className="flex items-center gap-1.5 text-[10px] font-bold tracking-wide text-ink/45 uppercase">
                  <LockKeyhole className="h-3.5 w-3.5" aria-hidden="true" />
                  NIK
                </dt>
                <dd className="mt-1.5 font-mono text-sm font-bold">
                  {student.nik}
                </dd>
              </div>
              <div className="rounded-xl border-2 border-ink bg-cream p-3.5 shadow-brutal-sm">
                <dt className="text-[10px] font-bold tracking-wide text-ink/45 uppercase">
                  Program studi
                </dt>
                <dd className="mt-1.5 text-sm font-bold">{student.prodi}</dd>
              </div>
              <div className="rounded-xl border-2 border-ink bg-cream p-3.5 shadow-brutal-sm">
                <dt className="text-[10px] font-bold tracking-wide text-ink/45 uppercase">
                  Semester
                </dt>
                <dd className="mt-1.5 text-sm font-bold">
                  {student.semester}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Eye className="h-5 w-5" aria-hidden="true" />
                <CardTitle className="text-lg">Data sensitif</CardTitle>
              </div>
              <CardDescription>
                NIK adalah data pribadi. Nilai ini hanya boleh terlihat oleh
                Anda, Admin, atau Orang Tua yang terverifikasi.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-xl border-2 border-ink bg-lime/40 p-4 text-xs leading-6 text-ink/70">
                <p className="font-bold text-ink">Akses baca saja</p>
                <p className="mt-1">
                  Mahasiswa tidak dapat mengubah NIM, NIK, nilai, atau catatan
                  perilaku dari dashboard ini.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-ink text-white">
            <CardHeader>
              <CardTitle className="text-white">
                Transkrip & perilaku.
              </CardTitle>
              <CardDescription className="text-white/60">
                Tabel nilai lengkap dan riwayat perilaku tersedia sekarang.
                Keduanya hanya memuat data milik akun Anda.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/dashboard/mahasiswa/transkrip"
                  className={buttonStyles({ variant: "secondary", size: "sm" })}
                >
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  Transkrip
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/dashboard/mahasiswa/perilaku"
                  className={buttonStyles({ variant: "outline", size: "sm" })}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Perilaku
                </Link>
              </div>
              <p className="mt-4 font-mono text-[11px] text-white/55">
                {student._count.grades} nilai · {student._count.behaviorLogs}{" "}
                catatan tersimpan
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
