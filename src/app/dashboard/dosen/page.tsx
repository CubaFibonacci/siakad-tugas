import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  ClipboardList,
  Clock,
  GraduationCap,
  MessageSquareText,
  NotebookPen,
  ShieldCheck,
} from "lucide-react";

import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/lib/auth/session";
import { getStudentsForDosen } from "@/lib/data/academic";
import {
  getAssignmentsForLecturer,
  getClassesForLecturer,
} from "@/lib/data/learning";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Dashboard Dosen",
};

export const instant = false;

const shortcuts = [
  {
    icon: Clock,
    title: "Jadwal mengajar",
    description: "Agenda mingguan seluruh kelas yang Anda ampu.",
    href: "/dashboard/dosen/jadwal",
  },
  {
    icon: BookOpen,
    title: "Daftar kelas",
    description: "Mahasiswa, absensi, progres nilai, dan tugas per kelas.",
    href: "/dashboard/dosen/kelas",
  },
  {
    icon: ClipboardList,
    title: "Input nilai",
    description: "Input dan perbarui nilai mahasiswa per kelas yang Anda ampu.",
    href: "/dashboard/dosen/nilai",
  },
  {
    icon: MessageSquareText,
    title: "Catatan perilaku",
    description: "Catat perilaku positif, pelanggaran, dan sikap mahasiswa.",
    href: "/dashboard/dosen/perilaku",
  },
  {
    icon: NotebookPen,
    title: "Tugas",
    description: "Buat tugas dan pantau pengumpulan mahasiswa.",
    href: "/dashboard/dosen/tugas",
  },
  {
    icon: CalendarDays,
    title: "Event & kalender",
    description: "Masa KRS, UTS/UAS, libur, dan agenda kampus.",
    href: "/dashboard/dosen/kalender",
  },
] as const;

export default async function DosenDashboardPage() {
  const user = await requireRole("DOSEN");

  if (!user.lecturerId || !user.lecturer) {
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

  const lecturerId = user.lecturerId;
  const lecturerName = user.lecturer.nama;

  const [lecturer, classes, assignments, students] = await Promise.all([
    prisma.lecturer.findUnique({
      where: { id: lecturerId },
      select: {
        identifierType: true,
        identifierNumber: true,
        _count: { select: { grades: true, behaviorLogs: true } },
      },
    }),
    getClassesForLecturer(lecturerId),
    getAssignmentsForLecturer(lecturerId),
    getStudentsForDosen(lecturerId),
  ]);

  const identifierType = lecturer?.identifierType ?? "NIDN/NIDK";
  const identifierNumber = lecturer?.identifierNumber ?? "Belum diisi";
  const gradeCount = lecturer?._count.grades ?? 0;
  const behaviorCount = lecturer?._count.behaviorLogs ?? 0;

  const pendingAssignments = assignments.filter(
    (assignment) => assignment.submittedCount < assignment.totalStudents,
  ).length;

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Dosen workspace"
        title={`Halo, ${lecturerName}.`}
        description="Kelola kelas, nilai, tugas, dan catatan perilaku. Setiap aksi tercatat atas nama Anda dan dibatasi oleh kepemilikan kelas."
        action={<Badge variant="lime">Dosen</Badge>}
      />

      <section
        aria-label="Ringkasan data dosen"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label="Kelas diampu"
          value={classes.length}
          icon={BookOpen}
          accent="purple"
          hint="Kepemilikan lecturerId"
        />
        <StatCard
          label="Mahasiswa"
          value={students.length}
          icon={GraduationCap}
          accent="lime"
          hint="Terdaftar di kelas Anda"
        />
        <StatCard
          label="Tugas aktif"
          value={pendingAssignments}
          icon={NotebookPen}
          accent={pendingAssignments > 0 ? "orange" : "cream"}
          hint={`${assignments.length} tugas total`}
        />
        <StatCard
          label="Nilai diinput"
          value={gradeCount}
          icon={ClipboardList}
          accent="white"
          hint={`${behaviorCount} catatan perilaku`}
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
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
                <dd className="text-right text-sm font-bold">{lecturerName}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 border-b-2 border-dashed border-ink/15 pb-3">
                <dt className="text-xs font-bold tracking-wide text-ink/45 uppercase">
                  {identifierType}
                </dt>
                <dd className="font-mono text-sm">
                  {identifierNumber}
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

            <div className="mt-4 flex items-start gap-2 rounded-lg border-2 border-ink bg-lime/40 p-3 text-xs leading-5 text-ink/70">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>
                <strong>lecturerId</strong> untuk nilai dan catatan selalu
                diambil dari sesi, bukan dari body request.
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Kewenangan Anda</CardTitle>
            <CardDescription>
              Akses cepat ke area kerja utama sesuai kepemilikan kelas.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {shortcuts.map((shortcut) => {
                const Icon = shortcut.icon;
                return (
                  <li key={shortcut.href}>
                    <Link
                      href={shortcut.href}
                      className="group flex items-start gap-3 rounded-xl border-2 border-ink bg-cream p-3.5 shadow-brutal-sm transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-white">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="flex items-center gap-1 text-sm font-bold">
                          {shortcut.title}
                          <ArrowUpRight
                            className="h-3.5 w-3.5 opacity-40 transition-opacity group-hover:opacity-100"
                            aria-hidden="true"
                          />
                        </p>
                        <p className="mt-0.5 text-xs leading-5 text-ink/60">
                          {shortcut.description}
                        </p>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
