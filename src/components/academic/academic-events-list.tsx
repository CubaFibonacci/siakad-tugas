import { CalendarDays, MapPin } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { AcademicEventRow, AcademicEventTypeValue } from "@/lib/dto";
import { formatDate } from "@/lib/format";

const TYPE_LABELS: Record<AcademicEventTypeValue, string> = {
  KRS: "KRS",
  UTS: "UTS",
  UAS: "UAS",
  LIBUR: "Libur",
  EVENT: "Event",
};

const TYPE_BADGES: Record<
  AcademicEventTypeValue,
  "purple" | "danger" | "lime" | "white" | "dark"
> = {
  KRS: "purple",
  UTS: "danger",
  UAS: "danger",
  LIBUR: "lime",
  EVENT: "white",
};

export function AcademicEventsList({ events }: { events: AcademicEventRow[] }) {
  if (events.length === 0) {
    return (
      <Card>
        <CardContent className="flex items-start gap-3 p-5">
          <CalendarDays className="mt-0.5 h-5 w-5" aria-hidden="true" />
          <div>
            <p className="text-sm font-bold">Belum ada event akademik.</p>
            <p className="mt-1 text-xs leading-5 text-ink/55">
              Admin belum menambahkan agenda untuk semester ini.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <ol className="space-y-3">
      {events.map((event) => {
        const sameDay =
          !event.selesai ||
          event.mulai.slice(0, 10) === event.selesai.slice(0, 10);

        return (
          <li key={event.id}>
            <Card className="p-4 shadow-brutal-sm transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-cream">
                    <CalendarDays className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold">{event.judul}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-ink/50">
                      {sameDay
                        ? formatDate(event.mulai)
                        : `${formatDate(event.mulai)} – ${formatDate(event.selesai!)}`}
                    </p>
                    {event.deskripsi ? (
                      <p className="mt-2 max-w-2xl text-xs leading-5 text-ink/65">
                        {event.deskripsi}
                      </p>
                    ) : null}
                    {event.lokasi ? (
                      <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-ink/50">
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        {event.lokasi}
                      </p>
                    ) : null}
                  </div>
                </div>
                <Badge variant={TYPE_BADGES[event.tipe]}>
                  {TYPE_LABELS[event.tipe]}
                </Badge>
              </div>
            </Card>
          </li>
        );
      })}
    </ol>
  );
}
