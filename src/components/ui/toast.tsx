"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Info, TriangleAlert, X } from "lucide-react";

import {
  TOAST_EVENT,
  type ToastPayload,
  type ToastVariant,
} from "@/lib/client/toast";
import { cn } from "@/lib/utils";

type ToastItem = {
  id: number;
  message: string;
  variant: ToastVariant;
};

const AUTO_DISMISS_MS = 4200;

const STYLES: Record<ToastVariant, string> = {
  success: "border-ink bg-lime text-ink",
  error: "border-ink bg-red-200 text-ink",
  info: "border-ink bg-brand text-ink",
};

function ToastIcon({ variant }: { variant: ToastVariant }) {
  if (variant === "error") {
    return <TriangleAlert className="h-5 w-5 shrink-0" aria-hidden="true" />;
  }
  if (variant === "info") {
    return <Info className="h-5 w-5 shrink-0" aria-hidden="true" />;
  }
  return <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />;
}

export function ToastViewport() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  useEffect(() => {
    function dismiss(id: number) {
      setToasts((current) => current.filter((toast) => toast.id !== id));
      const timer = timers.current.get(id);
      if (timer) {
        clearTimeout(timer);
        timers.current.delete(id);
      }
    }

    function handleToast(event: Event) {
      const detail = (event as CustomEvent<ToastPayload>).detail;
      if (!detail?.message) {
        return;
      }

      const id = nextId.current;
      nextId.current += 1;

      setToasts((current) => [
        ...current.slice(-2),
        {
          id,
          message: detail.message,
          variant: detail.variant ?? "success",
        },
      ]);

      const timer = setTimeout(() => dismiss(id), AUTO_DISMISS_MS);
      timers.current.set(id, timer);
    }

    window.addEventListener(TOAST_EVENT, handleToast);
    const activeTimers = timers.current;

    return () => {
      window.removeEventListener(TOAST_EVENT, handleToast);
      for (const timer of activeTimers.values()) {
        clearTimeout(timer);
      }
      activeTimers.clear();
    };
  }, []);

  function dismiss(id: number) {
    setToasts((current) => current.filter((toast) => toast.id !== id));
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
  }

  if (toasts.length === 0) {
    return null;
  }

  return (
    <div
      aria-live="polite"
      aria-label="Notifikasi"
      className="pointer-events-none fixed right-4 bottom-4 z-[100] flex w-full max-w-sm flex-col gap-2 sm:right-6 sm:bottom-6"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className={cn(
            "pointer-events-auto flex items-start gap-3 rounded-xl border-2 p-3.5 shadow-brutal",
            STYLES[toast.variant],
          )}
        >
          <ToastIcon variant={toast.variant} />
          <p className="min-w-0 flex-1 text-sm font-bold leading-5">
            {toast.message}
          </p>
          <button
            type="button"
            onClick={() => dismiss(toast.id)}
            aria-label="Tutup notifikasi"
            className="rounded-md border-2 border-transparent p-0.5 transition-colors hover:border-ink/40"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
