import Link from "next/link";
import {
  AlertTriangle,
  BellRing,
  CalendarClock,
  ReceiptText,
  ShieldAlert,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { ImportantNotification } from "@/lib/dto";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

const toneStyles = {
  danger: {
    Icon: ShieldAlert,
    badge: "danger" as const,
    className: "bg-red-100",
    label: "Penting",
  },
  warning: {
    Icon: AlertTriangle,
    badge: "outline" as const,
    className: "bg-lime/50",
    label: "Perhatian",
  },
  info: {
    Icon: BellRing,
    badge: "white" as const,
    className: "bg-brand/25",
    label: "Info",
  },
} as const;

function NotificationIcon({ notification }: { notification: ImportantNotification }) {
  if (notification.id.startsWith("task-")) {
    return <CalendarClock className="h-4 w-4" aria-hidden="true" />;
  }
  if (notification.id.startsWith("invoice-")) {
    return <ReceiptText className="h-4 w-4" aria-hidden="true" />;
  }
  return <AlertTriangle className="h-4 w-4" aria-hidden="true" />;
}

export function ImportantNotifications({
  notifications,
  childName,
}: {
  notifications: ImportantNotification[];
  childName: string;
}) {
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-ink bg-ink px-5 py-4 text-white sm:px-6">
        <div className="flex items-center gap-2">
          <BellRing className="h-5 w-5 text-lime" aria-hidden="true" />
          <div>
            <p className="font-display text-lg leading-tight">
              Informasi penting
            </p>
            <p className="text-[11px] font-medium text-white/55">
              Notifikasi real-time untuk {childName}
            </p>
          </div>
        </div>
        <Badge variant={notifications.length > 0 ? "danger" : "lime"}>
          {notifications.length > 0
            ? `${notifications.length} perlu perhatian`
            : "Semua terkendali"}
        </Badge>
      </div>

      <div className="p-4 sm:p-5">
        {notifications.length === 0 ? (
          <div className="flex items-start gap-3 rounded-xl border-2 border-ink bg-lime/30 p-4">
            <BellRing className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-bold">Tidak ada peringatan penting.</p>
              <p className="mt-1 text-xs leading-5 text-ink/60">
                Tugas, tagihan UKT, absensi, dan catatan perilaku anak berada
                dalam kondisi aman saat ini.
              </p>
            </div>
          </div>
        ) : (
          <ul className="grid gap-3 lg:grid-cols-2">
            {notifications.map((notification) => {
              const tone = toneStyles[notification.tone];

              return (
                <li key={notification.id}>
                  <Link
                    href={notification.href}
                    className={cn(
                      "group flex h-full items-start gap-3 rounded-xl border-2 border-ink p-3.5 shadow-brutal-sm transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none",
                      tone.className,
                    )}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-white">
                      <NotificationIcon notification={notification} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold">
                          {notification.title}
                        </span>
                        <Badge variant={tone.badge}>{tone.label}</Badge>
                      </span>
                      <span className="mt-1 block text-xs leading-5 text-ink/65">
                        {notification.description}
                      </span>
                      {notification.meta ? (
                        <span className="mt-1 block font-mono text-[10px] text-ink/45">
                          {formatDateTime(notification.meta)}
                        </span>
                      ) : null}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Card>
  );
}
