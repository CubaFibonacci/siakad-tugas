import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Check,
  ClipboardList,
  GraduationCap,
  History,
  Link2,
  LockKeyhole,
  School,
  ShieldCheck,
  Sparkles,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";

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
import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Dashboard Admin",
};

export const instant = false;

const securityChecks = [
  "Cookie sesi HttpOnly + SameSite=Lax",
  "Sesi dapat dicabut lewat tabel UserSession",
  "Login dibatasi 5 kegagalan per email / 15 menit",
  "Akses ORTU diverifikasi via ParentStudent",
];

const nextSteps = [
  {
    title: "Kelola mahasiswa",
    description:
      "Tambah, ubah role, nonaktifkan, atau hapus akun dengan proteksi admin terakhir.",
    icon: Users,
    href: "/dashboard/admin/pengguna/mahasiswa",
  },
  {
    title: "Kelola keuangan",
    description:
      "Catat tagihan UKT/praktikum dan pembayaran cicilan per mahasiswa.",
    icon: Wallet,
    href: "/dashboard/admin/keuangan",
  },
  {
    title: "Event & kalender akademik",
    description:
      "Atur masa KRS, UTS/UAS, libur, dan event kampus dalam satu kalender.",
    icon: CalendarDays,
    href: "/dashboard/admin/kalender",
  },
  {
    title: "Mata kuliah & kelas",
    description:
      "Atur master mata kuliah, plotting dosen pengampu, jadwal, dan mahasiswa per kelas.",
    icon: School,
    href: "/dashboard/admin/mata-kuliah",
  },
  {
    title: "Kelola nilai",
    description:
      "Tambah, ubah, atau hapus nilai lintas mahasiswa dan dosen pengampu.",
    icon: ClipboardList,
    href: "/dashboard/admin/nilai",
  },
  {
    title: "Aktivitas terbaru",
    description:
      "Telusuri login, mutasi data, tagihan, pembayaran, dan event terbaru.",
    icon: History,
    href: "/dashboard/admin/aktivitas",
  },
  {
    title: "Penautan anak",
    description:
      "Kelola relasi ParentStudent tanpa self-linking dari sisi orang tua.",
    icon: Link2,
    href: "/dashboard/admin/tautan",
  },
  {
    title: "Rekap akademik",
    description:
      "Pantau nilai, rata-rata, perilaku, dan akses orang tua seluruh mahasiswa.",
    icon: GraduationCap,
    href: "/dashboard/admin/akademik",
  },
];

type AdminDashboardCounts = {
  userCount: number;
  studentCount: number;
  lecturerCount: number;
  parentCount: number;
  linkCount: number;
  gradeCount: number;
  logCount: number;
  invoiceCount: number;
  unpaidInvoiceCount: number;
  eventCount: number;
};

export default async function AdminDashboardPage() {
  const user = await requireRole("ADMIN");

  const [counts] = await prisma.$queryRaw<AdminDashboardCounts[]>`
    SELECT
      (SELECT COUNT(*)::int FROM "User") AS "userCount",
      (SELECT COUNT(*)::int FROM "Student") AS "studentCount",
      (SELECT COUNT(*)::int FROM "Lecturer") AS "lecturerCount",
      (SELECT COUNT(*)::int FROM "Parent") AS "parentCount",
      (SELECT COUNT(*)::int FROM "ParentStudent") AS "linkCount",
      (SELECT COUNT(*)::int FROM "Grade") AS "gradeCount",
      (SELECT COUNT(*)::int FROM "BehaviorLog") AS "logCount",
      (SELECT COUNT(*)::int FROM "FinanceInvoice") AS "invoiceCount",
      (SELECT COUNT(*)::int FROM "FinanceInvoice" WHERE "status" <> 'PAID'::"InvoiceStatus") AS "unpaidInvoiceCount",
      (SELECT COUNT(*)::int FROM "AcademicEvent") AS "eventCount"
  `;

  const {
    userCount,
    studentCount,
    lecturerCount,
    parentCount,
    linkCount,
    gradeCount,
    logCount,
    invoiceCount,
    unpaidInvoiceCount,
    eventCount,
  } = counts ?? {
    userCount: 0,
    studentCount: 0,
    lecturerCount: 0,
    parentCount: 0,
    linkCount: 0,
    gradeCount: 0,
    logCount: 0,
    invoiceCount: 0,
    unpaidInvoiceCount: 0,
    eventCount: 0,
  };

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Admin workspace"
        title="Pusat kendali akademik."
        description={`Masuk sebagai ${user.email}. Pantau data inti dan pastikan isolasi akses tetap utuh.`}
        action={<Badge variant="purple">Akses penuh</Badge>}
      />

      <section
        aria-label="Ringkasan data"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label="Total pengguna"
          value={userCount}
          icon={Users}
          accent="purple"
          hint="Semua akun login"
        />
        <StatCard
          label="Mahasiswa"
          value={studentCount}
          icon={GraduationCap}
          accent="lime"
          hint="Profil aktif"
        />
        <StatCard
          label="Dosen"
          value={lecturerCount}
          icon={UserRound}
          accent="white"
          hint="Pengajar terdaftar"
        />
        <StatCard
          label="Orang tua"
          value={parentCount}
          icon={ShieldCheck}
          accent="cream"
          hint="Akun read-only"
        />
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader>
            <div className="flex items-start justify-between gap-4">
              <div>
                <CardTitle>Relasi & data akademik</CardTitle>
                <CardDescription>
                  Angka langsung dari PostgreSQL — bukan data contoh di UI.
                </CardDescription>
              </div>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-brand shadow-brutal-sm">
                <Link2 className="h-5 w-5" aria-hidden="true" />
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <dl className="divide-y-2 divide-dashed divide-ink/15">
              <div className="flex items-center justify-between gap-4 py-3.5">
                <dt className="flex items-center gap-2.5 text-sm font-medium text-ink/70">
                  <Link2 className="h-4 w-4" aria-hidden="true" />
                  Tautan orang tua ↔ anak
                </dt>
                <dd className="font-display text-lg">{linkCount}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3.5">
                <dt className="flex items-center gap-2.5 text-sm font-medium text-ink/70">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  Nilai tercatat
                </dt>
                <dd className="font-display text-lg">{gradeCount}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3.5">
                <dt className="flex items-center gap-2.5 text-sm font-medium text-ink/70">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Catatan perilaku
                </dt>
                <dd className="font-display text-lg">{logCount}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3.5">
                <dt className="flex items-center gap-2.5 text-sm font-medium text-ink/70">
                  <Wallet className="h-4 w-4" aria-hidden="true" />
                  Tagihan belum lunas
                </dt>
                <dd className="font-display text-lg">
                  {unpaidInvoiceCount}/{invoiceCount}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3.5">
                <dt className="flex items-center gap-2.5 text-sm font-medium text-ink/70">
                  <CalendarDays className="h-4 w-4" aria-hidden="true" />
                  Event akademik
                </dt>
                <dd className="font-display text-lg">{eventCount}</dd>
              </div>
            </dl>

            <div className="mt-3 rounded-xl border-2 border-ink bg-lime/50 p-3.5 text-xs leading-5 text-ink/70">
              <strong className="text-ink">Uji isolasi:</strong> akun ortu demo
              hanya tertaut ke satu mahasiswa. Akses ke mahasiswa lain harus
              menghasilkan 403, bukan data.
            </div>
          </CardContent>
        </Card>

        <Card className="bg-ink text-white">
          <CardHeader>
            <div className="flex items-center gap-2">
              <LockKeyhole className="h-5 w-5 text-lime" aria-hidden="true" />
              <p className="text-[10px] font-bold tracking-[0.22em] text-white/50 uppercase">
                Security posture
              </p>
            </div>
            <CardTitle className="text-white">Empat lapis pertahanan.</CardTitle>
            <CardDescription className="text-white/60">
              Proxy hanya lapis pertama. Otorisasi data tetap dilakukan di
              server.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {securityChecks.map((check) => (
                <li key={check} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-lime/40 bg-lime/15">
                    <Check className="h-3 w-3 text-lime" aria-hidden="true" />
                  </span>
                  <span className="text-xs leading-5 text-white/75">
                    {check}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-5 rounded-xl border border-white/15 bg-white/5 p-3 font-mono text-[11px] leading-5 text-white/55">
              <p className="text-lime">if (!verifyParentAccess(...))</p>
              <p className="pl-4">return 403;</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Pengelolaan data aktif.</CardTitle>
              <CardDescription>
                Modul pengguna, keuangan, kalender akademik, nilai, dan aktivitas
                terbaru tersedia dari satu dashboard.
              </CardDescription>
            </div>
            <Badge variant="lime">Modul lengkap</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {nextSteps.map((step) => {
              const Icon = step.icon;
              return (
                <Link
                  key={step.title}
                  href={step.href}
                  className="group flex gap-3 rounded-xl border-2 border-ink bg-cream p-4 shadow-brutal-sm transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-white">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="flex items-center gap-1 text-sm font-bold">
                      {step.title}
                      <ArrowUpRight
                        className="h-3.5 w-3.5 opacity-40 transition-opacity group-hover:opacity-100"
                        aria-hidden="true"
                      />
                    </p>
                    <p className="mt-1 text-xs leading-5 text-ink/60">
                      {step.description}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
