import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  ClipboardList,
  GraduationCap,
  MapPin,
  Users,
} from "lucide-react";

import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/lib/auth/session";
import { dayLabel, getClassesForLecturer } from "@/lib/data/learning";

export const metadata: Metadata = {
  title: "Daftar Kelas",
};

export const instant = false;

export default async function DosenClassesPage() {
  const user = await requireRole("DOSEN");

  if (!user.lecturerId) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Dosen · Kelas"
          title="Profil dosen tidak ditemukan."
          description="Akun ini belum memiliki profil Lecturer."
        />
        <Alert variant="error">
          Hubungi Admin untuk melengkapi profil dosen.
        </Alert>
      </div>
    );
  }

  const classes = await getClassesForLecturer(user.lecturerId);
  const studentCount = classes.reduce(
    (total, item) => total + item.studentCount,
    0,
  );
  const assignmentCount = classes.reduce(
    (total, item) => total + item.assignmentCount,
    0,
  );

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Dosen · Kelas"
        title="Daftar kelas yang Anda ampu."
        description="Buka detail kelas untuk melihat mahasiswa, riwayat absensi, progres nilai, jadwal, dan tugas."
        action={
          <Badge variant="purple">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            {classes.length} kelas
          </Badge>
        }
      />

      <section
        aria-label="Ringkasan kelas"
        className="grid gap-4 sm:grid-cols-3"
      >
        <StatCard
          label="Kelas"
          value={classes.length}
          icon={BookOpen}
          accent="purple"
          hint="Kepemilikan dari sesi dosen"
        />
        <StatCard
          label="Mahasiswa terdaftar"
          value={studentCount}
          icon={GraduationCap}
          accent="lime"
          hint="Akumulasi seluruh kelas"
        />
        <StatCard
          label="Tugas aktif"
          value={assignmentCount}
          icon={ClipboardList}
          accent="cream"
          hint="Tugas yang Anda buat"
        />
      </section>

      {classes.length === 0 ? (
        <Card>
          <CardContent className="p-5">
            <p className="text-sm font-bold">Belum ada kelas.</p>
            <p className="mt-1 text-xs leading-5 text-ink/55">
              Admin belum menetapkan kelas untuk akun dosen ini.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {classes.map((item) => (
            <Card key={item.id} className="flex flex-col">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[10px] font-bold tracking-wide text-ink/45">
                      {item.courseKode} · Semester {item.semester}
                    </p>
                    <CardTitle className="mt-0.5 text-xl">
                      {item.courseNama}
                    </CardTitle>
                    <p className="mt-1 text-xs font-bold text-ink/60">
                      Kelas {item.nama} · {item.sks} SKS
                    </p>
                  </div>
                  <Badge variant="white">{item.prodi}</Badge>
                </div>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-between gap-4 pt-0">
                <dl className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-lg border-2 border-ink/15 bg-cream p-2.5">
                    <dt className="font-bold text-ink/45 uppercase">
                      Mahasiswa
                    </dt>
                    <dd className="mt-0.5 flex items-center gap-1.5 font-bold">
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      {item.studentCount}
                    </dd>
                  </div>
                  <div className="rounded-lg border-2 border-ink/15 bg-cream p-2.5">
                    <dt className="font-bold text-ink/45 uppercase">Tugas</dt>
                    <dd className="mt-0.5 flex items-center gap-1.5 font-bold">
                      <ClipboardList
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                      {item.assignmentCount}
                    </dd>
                  </div>
                  <div className="rounded-lg border-2 border-ink/15 bg-cream p-2.5">
                    <dt className="font-bold text-ink/45 uppercase">Jadwal</dt>
                    <dd className="mt-0.5 flex items-center gap-1.5 font-bold">
                      <CalendarClock
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                      {item.scheduleCount} sesi
                    </dd>
                  </div>
                  <div className="rounded-lg border-2 border-ink/15 bg-cream p-2.5">
                    <dt className="font-bold text-ink/45 uppercase">Ruang</dt>
                    <dd className="mt-0.5 flex items-center gap-1.5 font-bold">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      {item.ruang ?? "—"}
                    </dd>
                  </div>
                </dl>

                <p className="text-[11px] leading-5 text-ink/55">
                  {item.nextSchedule
                    ? `Jadwal berikutnya: ${dayLabel(item.nextSchedule.hari)}, ${item.nextSchedule.mulai}–${item.nextSchedule.selesai} di ${item.nextSchedule.ruang}.`
                    : "Belum ada jadwal rutin untuk kelas ini."}
                </p>

                <Link
                  href={`/dashboard/dosen/kelas/${item.id}`}
                  className="inline-flex items-center justify-between gap-2 rounded-xl border-2 border-ink bg-brand px-3.5 py-2.5 text-sm font-bold shadow-brutal-sm transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none"
                >
                  Buka detail kelas
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
