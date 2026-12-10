import type { SelectHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

export function selectStyles(className?: string) {
  return cn(
    "h-11 w-full appearance-none rounded-xl border-2 border-ink bg-white px-3.5 pr-10 text-sm font-medium text-ink shadow-brutal-sm",
    "focus:outline-none focus:ring-2 focus:ring-brand focus:ring-offset-2 focus:ring-offset-paper",
    "disabled:cursor-not-allowed disabled:opacity-60",
    className,
  );
}

export function Select({
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative z-0 focus-within:z-20">
      <select className={selectStyles(className)} {...props}>
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2"
        aria-hidden="true"
      />
    </div>
  );
}
