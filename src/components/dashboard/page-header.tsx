import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
  className,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className="max-w-2xl">
        <p className="text-[10px] font-bold tracking-[0.25em] text-ink/45 uppercase">
          {eyebrow}
        </p>
        <h1 className="mt-2 font-display text-3xl leading-[1.05] tracking-tight text-balance sm:text-4xl">
          {title}
        </h1>
        <p className="mt-2 text-sm leading-6 text-ink/60">{description}</p>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
