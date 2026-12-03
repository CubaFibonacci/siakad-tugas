import type { HTMLAttributes } from "react";
import { AlertTriangle, CheckCircle2, Info } from "lucide-react";

import { cn } from "@/lib/utils";

const variants = {
  error: {
    className: "bg-red-100",
    Icon: AlertTriangle,
  },
  success: {
    className: "bg-lime",
    Icon: CheckCircle2,
  },
  info: {
    className: "bg-brand/30",
    Icon: Info,
  },
} as const;

export function Alert({
  className,
  variant = "info",
  children,
  ...props
}: HTMLAttributes<HTMLDivElement> & {
  variant?: keyof typeof variants;
}) {
  const { className: variantClass, Icon } = variants[variant];

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-3 rounded-xl border-2 border-ink p-3.5 text-sm font-medium shadow-brutal-sm",
        variantClass,
        className,
      )}
      {...props}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="leading-6">{children}</div>
    </div>
  );
}
