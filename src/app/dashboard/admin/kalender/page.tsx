import type { Metadata } from "next";
import { CalendarDays } from "lucide-react";

import { AdminCalendarManager } from "@/components/admin/admin-calendar-manager";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/lib/auth/session";
import { getGlobalAcademicEvents } from "@/lib/data/admin";

export const metadata: Metadata = {
  title: "Kalender Akademik",
};

export const instant = false;

export default async function AdminCalendarPage() {
  await requireRole("ADMIN");
  const events = await getGlobalAcademicEvents();

  return (
    <div>
      <PageHeader
        eyebrow="Admin · Kalender"
        title="Event & kalender akademik."
        description="Kelola masa KRS, jadwal UTS/UAS, libur, dan event kampus. Event multi-hari ditampilkan pada setiap tanggal yang tercakup."
        action={
          <Badge variant="purple">
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            {events.length} event
          </Badge>
        }
      />
      <AdminCalendarManager events={events} />
    </div>
  );
}
