import Link from "next/link";
import { Clock, MapPin } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { buttonStyles } from "@/components/ui/button";
import type { ClassScheduleRow } from "@/lib/dto";

const DAY_LABELS = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
] as const;

const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

export function ScheduleList({
  schedules,
  classHref,
}: {
  schedules: ClassScheduleRow[];
  classHref?: (schedule: ClassScheduleRow) => string;
}) {
  if (schedules.length === 0) {
    return (
      <Card className="p-5">
        <p className="text-sm font-bold">Belum ada jadwal.</p>
        <p className="mt-1 text-xs leading-5 text-ink/55">
          Jadwal kuliah akan muncul setelah kelas dan jadwal diinput.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      {DAY_ORDER.map((day) => {
        const items = schedules.filter((schedule) => schedule.hari === day);

        if (items.length === 0) {
          return null;
        }

        return (
          <section key={day} aria-label={`Jadwal hari ${DAY_LABELS[day]}`}>
            <div className="mb-2 flex items-center gap-2">
              <h2 className="font-display text-lg leading-tight">
                {DAY_LABELS[day]}
              </h2>
              <Badge variant="outline">{items.length} jadwal</Badge>
            </div>

            <div className="grid gap-3 xl:grid-cols-2">
              {items.map((schedule) => (
                <Card key={schedule.id} className="p-4 shadow-brutal-sm">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-[10px] font-bold tracking-wide text-ink/45">
                        {schedule.courseKode} · Semester {schedule.semester}
                      </p>
                      <p className="mt-0.5 text-sm font-bold">
                        {schedule.courseNama}
                      </p>
                      <p className="text-[11px] text-ink/55">
                        Kelas {schedule.className} · {schedule.sks} SKS
                      </p>
                    </div>
                    <Badge variant="purple">
                      {schedule.mulai}–{schedule.selesai}
                    </Badge>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-ink/55">
                    <span className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {schedule.mulai}–{schedule.selesai}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      {schedule.ruang}
                    </span>
                    <span>{schedule.lecturerNama}</span>
                  </div>

                  {classHref ? (
                    <Link
                      href={classHref(schedule)}
                      className={buttonStyles({
                        variant: "outline",
                        size: "sm",
                        className: "mt-3",
                      })}
                    >
                      Lihat kelas
                    </Link>
                  ) : null}
                </Card>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
