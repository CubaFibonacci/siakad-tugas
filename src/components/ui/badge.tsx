import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils";

type BadgeVariant = "purple" | "lime" | "white" | "dark" | "outline" | "danger";

const variants: Record<BadgeVariant, string> = {
  purple: "bg-brand text-ink",
  lime: "bg-lime text-ink",
  white: "bg-white text-ink",
  dark: "bg-ink text-white",
  outline: "bg-transparent text-ink",
  danger: "bg-red-400 text-ink",
};

export function Badge({
  className,
  variant = "white",
  ...props
}: HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border-2 border-ink px-2.5 py-1 text-[11px] font-bold tracking-wide uppercase shadow-brutal-sm",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
