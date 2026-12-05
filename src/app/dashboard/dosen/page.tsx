import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  ClipboardList,
  GraduationCap,
  NotebookPen,
  ShieldCheck,
  Users,
} from "lucide-react";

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
import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Dashboard Dosen",
};

export const instant = false;

const permissions = [
  {
    icon: Users,
    title: "Lihat mahasiswa",
    description: "Daftar mahasiswa untuk kebutuhan akademik.",
    href: "/dashboard/dosen/mahasiswa",
  },
  {
    icon: ClipboardList,
    title: "Input & edit nilai",
    description: "Nilai selalu dicatat atas nama dosen yang sedang login.",
    href: "/dashboard/dosen/nilai",
  },
  {
    icon: NotebookPen,
    title: "Catatan perilaku",
    description: "Tambah catatan positif, pelanggaran, atau catatan biasa.",
    href: "/dashboard/dosen/perilaku",
  },
];

export default async function DosenDashboardPage() {
  const user = await requireRole("DOSEN");

  const [lecturer, studentCount] = await Promise.all([
    prisma.lecturer.findUnique({
      where: { userId: user.id },
      select: {
        id: true,
        identifierType: true,
        identifierNumber: true,
        nama: true,
        _count: { select: { grades: true, behaviorLogs: true } },
      },
    }),
    prisma.student.count(),
  ]);

  if (!lecturer) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Dosen workspace"
          title="Profil dosen tidak ditemukan."
          description="Akun ini memiliki role DOSEN, tetapi belum memiliki profil Lecturer."
        />
        <Alert variant="error">
          Hubungi Admin untuk melengkapi profil dosen sebelum menggunakan
          dashboard.
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Dosen workspace"
        title={`Halo, ${lecturer.nama}.`}
        description="Kelola nilai dan catatan perilaku mahasiswa. Setiap aksi akan tercatat atas nama Anda."
        action={<Badge variant="lime">Dosen</Badge>}
      />

      <section
        aria-label="Ringkasan data dosen"
        className="grid gap-4 sm:grid-cols-3"
      >
        <StatCard
          label="Mahasiswa"
          value={studentCount}
          icon={GraduationCap}
          accent="purple"
          hint="Dapat dilihat dosen"
        />
        <StatCard
          label="Nilai diinput"
          value={lecturer._count.grades}
          icon={BookOpen}
          accent="lime"
          hint="Atas nama Anda"
        />
        <StatCard
          label="Catatan perilaku"
          value={lecturer._count.behaviorLogs}
          icon={NotebookPen}
          accent="cream"
          hint="Riwayat yang Anda buat"
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Profil dosen</CardTitle>
            <CardDescription>
              Identitas pengajar yang terhubung ke akun ini.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="space-y-3">
              <div className="flex items-center justify-between gap-4 border-b-2 border-dashed border-ink/15 pb-3">
                <dt className="text-xs font-bold tracking-wide text-ink/45 uppercase">
                  Nama
                </dt>
                <dd className="text-right text-sm font-bold">{lecturer.nama}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 border-b-2 border-dashed border-ink/15 pb-3">
                <dt className="text-xs font-bold tracking-wide text-ink/45 uppercase">
                  {lecturer.identifierType ?? "NIDN/NIDK"}
                </dt>
                <dd className="font-mono text-sm">
                  {lecturer.identifierNumber ?? "Belum diisi"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 border-b-2 border-dashed border-ink/15 pb-3">
                <dt className="text-xs font-bold tracking-wide text-ink/45 uppercase">
                  Email
                </dt>
                <dd className="max-w-52 truncate font-mono text-xs">
                  {user.email}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-xs font-bold tracking-wide text-ink/45 uppercase">
                  Role
                </dt>
                <dd>
                  <Badge variant="purple">DOSEN</Badge>
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Kewenangan Anda</CardTitle>
            <CardDescription>
              Semua aksi tulis divalidasi di server dengan lecturerId dari sesi.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {permissions.map((permission) => {
                const Icon = permission.icon;
                return (
                  <li key={permission.title}>
                    <Link
                      href={permission.href}
                      className="group flex items-start gap-3 rounded-xl border-2 border-ink bg-cream p-3.5 shadow-brutal-sm transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-white">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="flex items-center gap-1 text-sm font-bold">
                          {permission.title}
                          <ArrowUpRight
                            className="h-3.5 w-3.5 opacity-40 transition-opacity group-hover:opacity-100"
                            aria-hidden="true"
                          />
                        </p>
                        <p className="mt-0.5 text-xs leading-5 text-ink/60">
                          {permission.description}
                        </p>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="mt-4 flex items-start gap-2 rounded-lg border-2 border-ink bg-lime/40 p-3 text-xs leading-5 text-ink/70">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                <strong>lecturerId</strong> untuk setiap nilai dan catatan wajib
                diambil dari sesi, bukan dari body request.
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
