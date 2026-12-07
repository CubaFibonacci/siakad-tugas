import type { Metadata } from "next";
import { CalendarDays, Clock, MapPin } from "lucide-react";

import { ScheduleList } from "@/components/academic/schedule-list";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/lib/auth/session";
import { getSchedulesForLecturer } from "@/lib/data/learning";

export const metadata: Metadata = {
  title: "Jadwal Mengajar",
};

export const instant = false;

export default async function DosenSchedulePage() {
  const user = await requireRole("DOSEN");

  if (!user.lecturerId) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Dosen · Jadwal"
          title="Profil dosen tidak ditemukan."
          description="Akun ini belum memiliki profil Lecturer."
        />
        <Alert variant="error">
          Hubungi Admin untuk melengkapi profil dosen.
        </Alert>
      </div>
    );
  }

  const schedules = await getSchedulesForLecturer(user.lecturerId);
  const classCount = new Set(schedules.map((schedule) => schedule.classId))
    .size;
  const dayCount = new Set(schedules.map((schedule) => schedule.hari)).size;

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Dosen · Jadwal"
        title="Jadwal mengajar."
        description="Agenda mingguan dari seluruh kelas yang Anda ampu. Setiap jadwal terhubung ke detail kelas."
        action={
          <Badge variant="purple">
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            {schedules.length} jadwal
          </Badge>
        }
      />

      <section
        aria-label="Ringkasan jadwal mengajar"
        className="grid gap-4 sm:grid-cols-3"
      >
        <StatCard
          label="Sesi mengajar"
          value={schedules.length}
          icon={Clock}
          accent="purple"
          hint="Total jadwal mingguan"
        />
        <StatCard
          label="Kelas"
          value={classCount}
          icon={CalendarDays}
          accent="lime"
          hint="Kelas yang Anda ampu"
        />
        <StatCard
          label="Hari aktif"
          value={dayCount}
          icon={MapPin}
          accent="cream"
          hint="Hari dengan jadwal"
        />
      </section>

      <ScheduleList
        schedules={schedules}
        classHref={(schedule) => `/dashboard/dosen/kelas/${schedule.classId}`}
      />
    </div>
  );
}
