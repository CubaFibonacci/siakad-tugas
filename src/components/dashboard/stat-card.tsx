import type { LucideIcon } from "lucide-react";

import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const accents = {
  purple: "bg-brand",
  lime: "bg-lime",
  white: "bg-white",
  cream: "bg-cream",
  orange: "bg-orange-300",
} as const;

export function StatCard({
  label,
  value,
  icon: Icon,
  accent = "purple",
  hint,
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  accent?: keyof typeof accents;
  hint?: string;
}) {
  return (
    <Card className="flex items-start justify-between gap-4 p-5">
      <div className="min-w-0">
        <p className="text-[10px] font-bold tracking-[0.18em] text-ink/45 uppercase">
          {label}
        </p>
        <p className="mt-2 font-display text-3xl leading-none tracking-tight">
          {value}
        </p>
        {hint ? (
          <p className="mt-2 text-xs leading-5 text-ink/50">{hint}</p>
        ) : null}
      </div>
      <span
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink shadow-brutal-sm",
          accents[accent],
        )}
      >
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
    </Card>
  );
}
