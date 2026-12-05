import Link from "next/link";

import { cn } from "@/lib/utils";

export function Logo({
  href = "/",
  className,
  inverted = false,
  compact = false,
  onClick,
}: {
  href?: string;
  className?: string;
  inverted?: boolean;
  compact?: boolean;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-label="SIAKAD — beranda"
      className={cn("group inline-flex items-center gap-2.5", className)}
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-lg border-2 border-ink bg-brand font-display text-lg text-ink shadow-brutal-sm transition-transform group-hover:-rotate-6">
        S
      </span>
      {compact ? (
        <span className="sr-only">SIAKAD</span>
      ) : (
        <span
          className={cn(
            "font-display text-xl tracking-tight",
            inverted ? "text-white" : "text-ink",
          )}
        >
          SIAKAD
        </span>
      )}
    </Link>
  );
}
