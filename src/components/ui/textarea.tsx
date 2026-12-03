import type { TextareaHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export function textareaStyles(className?: string) {
  return cn(
    "min-h-28 w-full rounded-xl border-2 border-ink bg-white px-3.5 py-3 text-sm font-medium text-ink",
    "placeholder:text-ink/40 shadow-[inset_2px_2px_0_0_rgba(17,17,17,0.06)]",
    "transition-shadow focus:outline-none focus:ring-2 focus:ring-brand focus:ring-offset-2 focus:ring-offset-white",
    "disabled:cursor-not-allowed disabled:opacity-60",
    className,
  );
}

export function Textarea({
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={textareaStyles(className)} {...props} />;
}
