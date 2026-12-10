import type { Metadata } from "next";
import { CalendarDays } from "lucide-react";

import { AcademicEventsList } from "@/components/academic/academic-events-list";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/lib/auth/session";
import { getGlobalAcademicEvents } from "@/lib/data/admin";

export const metadata: Metadata = {
  title: "Event & Kalender Akademik",
};

export const instant = false;

export default async function OrtuCalendarPage() {
  await requireRole("ORTU");
  const events = await getGlobalAcademicEvents();

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Orang tua · Kalender"
        title="Event & kalender akademik."
        description="Agenda akademik yang relevan untuk memantau jadwal penting anak Anda."
        action={
          <Badge variant="purple">
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            {events.length} event
          </Badge>
        }
      />
      <AcademicEventsList events={events} />
    </div>
  );
}
