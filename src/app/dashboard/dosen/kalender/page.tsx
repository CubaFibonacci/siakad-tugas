import type { Metadata } from "next";
import { CalendarDays } from "lucide-react";

import { AdminCalendarManager } from "@/components/admin/admin-calendar-manager";
import { PageHeader } from "@/components/dashboard/page-header";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/lib/auth/session";
import { getAcademicEventsForLecturer } from "@/lib/data/admin";

export const metadata: Metadata = {
  title: "Event & Kalender Akademik",
};

export const instant = false;

export default async function DosenCalendarPage() {
  const user = await requireRole("DOSEN");

  if (!user.lecturerId) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Dosen · Kalender"
          title="Profil dosen tidak ditemukan."
          description="Akun ini belum memiliki profil Lecturer."
        />
        <Alert variant="error">
          Hubungi Admin untuk melengkapi profil dosen sebelum mengelola agenda.
        </Alert>
      </div>
    );
  }

  const events = await getAcademicEventsForLecturer(user.lecturerId);

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Dosen · Kalender"
        title="Event & kalender akademik."
        description="Pantau agenda kampus dan kelola agenda pribadi atau jadwal kelas Anda. Event global hanya dapat diubah Admin."
        action={
          <Badge variant="purple">
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            {events.length} event
          </Badge>
        }
      />
      <AdminCalendarManager events={events} mode="dosen" />
    </div>
  );
}
