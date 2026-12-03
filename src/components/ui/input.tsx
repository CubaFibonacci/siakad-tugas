import type { InputHTMLAttributes, LabelHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export function inputStyles(className?: string) {
  return cn(
    "h-11 w-full rounded-xl border-2 border-ink bg-white px-3.5 text-sm font-medium text-ink",
    "placeholder:text-ink/40 shadow-[inset_2px_2px_0_0_rgba(17,17,17,0.06)]",
    "transition-shadow focus:outline-none focus:ring-2 focus:ring-brand focus:ring-offset-2 focus:ring-offset-white",
    "disabled:cursor-not-allowed disabled:opacity-60",
    "aria-invalid:border-red-600 aria-invalid:ring-red-500",
    className,
  );
}

export function Input({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={inputStyles(className)} {...props} />;
}

export function Label({
  className,
  ...props
}: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn("mb-2 block text-sm font-bold text-ink", className)}
      {...props}
    />
  );
}
