import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  GraduationCap,
  IdCard,
  LockKeyhole,
  NotebookPen,
  Sparkles,
  TrendingUp,
  Wallet,
} from "lucide-react";

import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { StudentProfileMissing } from "@/components/mahasiswa/student-profile-missing";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { calculateGradeMetrics } from "@/lib/academic";
import { requireRole } from "@/lib/auth/session";
import { getGradesForStudent } from "@/lib/data/academic";
import {
  getAssignmentsForStudent,
  getSchedulesForStudent,
} from "@/lib/data/learning";
import { formatGradePoint } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Dashboard Mahasiswa",
};

export const instant = false;

const shortcuts = [
  {
    href: "/dashboard/mahasiswa/nilai",
    label: "Nilai & IPK",
    description: "IPS per semester dan transkrip nilai.",
    icon: BookOpen,
  },
  {
    href: "/dashboard/mahasiswa/absensi",
    label: "Absensi",
    description: "Riwayat hadir, sakit, izin, dan alfa.",
    icon: CheckCircle2,
  },
  {
    href: "/dashboard/mahasiswa/kalender",
    label: "Kalender Akademik",
    description: "KRS, UTS/UAS, libur, dan event kampus.",
    icon: CalendarDays,
  },
  {
    href: "/dashboard/mahasiswa/keuangan",
    label: "Keuangan",
    description: "Tagihan UKT dan riwayat pembayaran.",
    icon: Wallet,
  },
  {
    href: "/dashboard/mahasiswa/tugas",
    label: "Tugas",
    description: "Deadline dan status pengumpulan.",
    icon: NotebookPen,
  },
  {
    href: "/dashboard/mahasiswa/jadwal",
    label: "Jadwal Kuliah",
    description: "Agenda mingguan per semester.",
    icon: Clock,
  },
] as const;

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
      _count: { select: { behaviorLogs: true } },
    },
  });

  if (!student) {
    return <StudentProfileMissing eyebrow="Mahasiswa workspace" />;
  }

  const [grades, assignments, schedules] = await Promise.all([
    getGradesForStudent(student.id),
    getAssignmentsForStudent(student.id, student.semester),
    getSchedulesForStudent(student.id, student.semester),
  ]);

  const metrics = calculateGradeMetrics(grades, student.semester);
  const pendingTasks = assignments.filter(
    (assignment) => !assignment.submission?.submittedAt,
  ).length;
  const nextSchedule = schedules[0] ?? null;

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Mahasiswa workspace"
        title={`Halo, ${student.nama}.`}
        description="Ringkasan akademik semester aktif. Semua data diambil berdasarkan sesi login, bukan parameter URL."
        action={<Badge variant="purple">Read-only</Badge>}
      />

      <section
        aria-label="Ringkasan data mahasiswa"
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
          label={`IPS Semester ${student.semester}`}
          value={formatGradePoint(metrics.ips)}
          icon={BookOpen}
          accent="lime"
          hint={`${metrics.semesterSks} SKS semester aktif`}
        />
        <StatCard
          label="Tugas belum dikumpulkan"
          value={pendingTasks}
          icon={NotebookPen}
          accent={pendingTasks > 0 ? "orange" : "cream"}
          hint={`Semester ${student.semester}`}
        />
        <StatCard
          label="Catatan perilaku"
          value={student._count.behaviorLogs}
          icon={Sparkles}
          accent="white"
          hint="Hanya dapat dibaca"
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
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
                <dt className="flex items-center gap-1.5 text-[10px] font-bold tracking-wide text-ink/45 uppercase">
                  <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                  Semester aktif
                </dt>
                <dd className="mt-1.5 text-sm font-bold">
                  {student.semester}
                </dd>
              </div>
            </dl>

            <div className="mt-4 flex items-start gap-2 rounded-lg border-2 border-ink bg-lime/40 p-3 text-xs leading-5 text-ink/70">
              <LockKeyhole
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>
                NIK hanya terlihat oleh Anda, Admin, dan Orang Tua yang
                terverifikasi.
              </span>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Jadwal berikutnya</CardTitle>
              <CardDescription>
                {nextSchedule
                  ? `${nextSchedule.courseNama} · ${nextSchedule.mulai}–${nextSchedule.selesai} · ${nextSchedule.ruang}`
                  : "Belum ada jadwal pada semester aktif."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link
                href="/dashboard/mahasiswa/jadwal"
                className={buttonStyles({ variant: "primary", size: "sm" })}
              >
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                Lihat jadwal kuliah
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </CardContent>
          </Card>

          <Card className="bg-ink text-white">
            <CardHeader>
              <CardTitle className="text-white">Akses cepat.</CardTitle>
              <CardDescription className="text-white/60">
                Modul akademik yang paling sering Anda gunakan.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/dashboard/mahasiswa/nilai"
                  className={buttonStyles({ variant: "secondary", size: "sm" })}
                >
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  Nilai & IPK
                </Link>
                <Link
                  href="/dashboard/mahasiswa/absensi"
                  className={buttonStyles({ variant: "outline", size: "sm" })}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Absensi
                </Link>
                <Link
                  href="/dashboard/mahasiswa/keuangan"
                  className={buttonStyles({ variant: "outline", size: "sm" })}
                >
                  <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                  Keuangan
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <section aria-labelledby="shortcut-heading">
        <h2 id="shortcut-heading" className="font-display text-2xl">
          Modul akademik
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {shortcuts.map((shortcut) => {
            const Icon = shortcut.icon;
            return (
              <Link
                key={shortcut.href}
                href={shortcut.href}
                className="group rounded-xl border-2 border-ink bg-white p-4 shadow-brutal-sm transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-lg border-2 border-ink bg-cream">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <p className="mt-2.5 flex items-center gap-1 text-sm font-bold">
                  {shortcut.label}
                  <ArrowRight
                    className="h-3.5 w-3.5 opacity-40 transition-opacity group-hover:opacity-100"
                    aria-hidden="true"
                  />
                </p>
                <p className="mt-0.5 text-xs leading-5 text-ink/55">
                  {shortcut.description}
                </p>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
