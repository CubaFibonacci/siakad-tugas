"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

import type { AppRole } from "@/lib/auth/roles";

const AUTO_REFRESH_ROLES: readonly AppRole[] = ["MAHASISWA", "ORTU"];

const MIN_REFRESH_INTERVAL_MS = 15_000;

export function DashboardAutoRefresh({ role }: { role: AppRole }) {
  const router = useRouter();
  const lastRefreshAt = useRef(0);

  useEffect(() => {
    if (!AUTO_REFRESH_ROLES.includes(role)) {
      return;
    }

    function refreshIfStale() {
      const now = Date.now();

      if (now - lastRefreshAt.current < MIN_REFRESH_INTERVAL_MS) {
        return;
      }

      lastRefreshAt.current = now;
      router.refresh();
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        refreshIfStale();
      }
    }

    function handlePageShow(event: PageTransitionEvent) {
      if (event.persisted) {
        refreshIfStale();
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", refreshIfStale);
    window.addEventListener("pageshow", handlePageShow);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", refreshIfStale);
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, [role, router]);

  return null;
}