"use client";

import { memo, useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import {
  LogOut,
  LockKeyhole,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  X,
} from "lucide-react";

import { Logo } from "@/components/brand/logo";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { ToastViewport } from "@/components/ui/toast";
import type { SessionUser } from "@/lib/auth/session";
import { ROLE_LABELS } from "@/lib/auth/roles";
import { cn } from "@/lib/utils";

import { DashboardNav } from "./dashboard-nav";
import { DashboardAutoRefresh } from "./dashboard-auto-refresh";

const SIDEBAR_STORAGE_KEY = "siakad.sidebar.collapsed";
const SIDEBAR_CHANGE_EVENT = "siakad:sidebar-change";

let sidebarMemory = false;

function subscribeSidebar(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(SIDEBAR_CHANGE_EVENT, callback);

  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(SIDEBAR_CHANGE_EVENT, callback);
  };
}

function getSidebarSnapshot(): boolean {
  try {
    const stored = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);

    if (stored === null) {
      return sidebarMemory;
    }

    return stored === "true";
  } catch {
    return sidebarMemory;
  }
}

function getServerSidebarSnapshot(): boolean {
  return false;
}

function setSidebarCollapsed(next: boolean) {
  sidebarMemory = next;

  try {
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
  } catch {
  }

  window.dispatchEvent(new Event(SIDEBAR_CHANGE_EVENT));
}

function UserAvatar({ name }: { name: string }) {
  const initial = name.trim().charAt(0).toUpperCase() || "?";

  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-lime font-display text-sm shadow-brutal-sm">
      {initial}
    </span>
  );
}

const SidebarBody = memo(function SidebarBody({
  user,
  roleLabel,
  compact,
  onToggle,
  onClose,
  onNavigate,
}: {
  user: SessionUser;
  roleLabel: string;
  compact: boolean;
  onToggle?: () => void;
  onClose?: () => void;
  onNavigate?: () => void;
}) {
  return (
    <>
      <div className={cn("border-b-2 border-ink p-5", compact && "px-3 py-4")}>
        <div
          className={cn(
            "flex items-center gap-2",
            compact ? "flex-col justify-center" : "justify-between",
          )}
        >
          <Logo
            href="/dashboard"
            compact={compact}
            onClick={onNavigate}
          />
          {onToggle ? (
            <button
              type="button"
              onClick={onToggle}
              aria-label={compact ? "Perluas sidebar" : "Ciutkan sidebar"}
              title={compact ? "Perluas sidebar" : "Ciutkan sidebar"}
              className={buttonStyles({
                variant: "outline",
                size: "icon",
                className: "h-8 w-8 shrink-0 rounded-lg",
              })}
            >
              {compact ? (
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          ) : null}
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup menu"
              className={buttonStyles({
                variant: "outline",
                size: "icon",
                className: "h-8 w-8 shrink-0 rounded-lg",
              })}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {!compact ? (
          <div className="mt-4 flex items-center justify-between gap-2">
            <Badge variant="purple">{roleLabel}</Badge>
            <span className="font-mono text-[10px] text-ink/45">
              SESI AKTIF
            </span>
          </div>
        ) : null}
      </div>

      <div className={cn("flex-1 overflow-y-auto p-4", compact && "px-2")}>
        {!compact ? (
          <p className="mb-3 px-3 text-[10px] font-bold tracking-[0.2em] text-ink/40 uppercase">
            Menu utama
          </p>
        ) : null}
        <DashboardNav
          role={user.role}
          collapsed={compact}
          onNavigate={onNavigate}
        />
      </div>

      <div className={cn("border-t-2 border-ink p-4", compact && "p-2")}>
        {!compact ? (
          <div className="rounded-xl border-2 border-ink bg-cream p-3 shadow-brutal-sm">
            <div className="flex items-center gap-2">
              <LockKeyhole className="h-4 w-4" aria-hidden="true" />
              <p className="text-xs font-bold uppercase tracking-wide">
                Sesi terlindungi
              </p>
            </div>
            <p className="mt-1.5 text-[11px] leading-5 text-ink/60">
              Cookie HttpOnly. Role diverifikasi ulang ke database pada setiap
              request.
            </p>
          </div>
        ) : (
          <div className="mb-2 flex justify-center">
            <span
              title="Sesi terlindungi"
              className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-ink bg-cream"
            >
              <LockKeyhole className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
        )}

        <form action="/api/auth/logout" method="post" className="mt-3">
          <button
            type="submit"
            className={buttonStyles({
              variant: "outline",
              size: "sm",
              className: compact ? "w-full px-0" : "w-full",
            })}
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            {compact ? <span className="sr-only">Keluar</span> : "Keluar"}
          </button>
        </form>
      </div>
    </>
  );
});

export function DashboardShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const collapsed = useSyncExternalStore(
    subscribeSidebar,
    getSidebarSnapshot,
    getServerSidebarSnapshot,
  );
  const [mobileOpenFor, setMobileOpenFor] = useState<string | null>(null);
  const mobileOpen = mobileOpenFor === pathname;
  const roleLabel = ROLE_LABELS[user.role];

  useEffect(() => {
    if (!mobileOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileOpenFor(null);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen]);

  const toggleCollapsed = useCallback(() => {
    setSidebarCollapsed(!collapsed);
  }, [collapsed]);

  const openMobile = useCallback(() => {
    setMobileOpenFor(pathname);
  }, [pathname]);

  const closeMobile = useCallback(() => {
    setMobileOpenFor(null);
  }, []);

  return (
    <div className="min-h-screen bg-paper">
      <DashboardAutoRefresh role={user.role} />
      <div className="mx-auto flex min-h-screen w-full max-w-[1600px]">
        <aside
          className={cn(
            "sticky top-0 hidden h-screen shrink-0 flex-col border-r-2 border-ink bg-white transition-[width] duration-200 lg:flex",
            collapsed ? "w-20" : "w-72",
          )}
        >
          <SidebarBody
            user={user}
            roleLabel={roleLabel}
            compact={collapsed}
            onToggle={toggleCollapsed}
          />
        </aside>

        {mobileOpen ? (
          <div
            className="fixed inset-0 z-50 lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Menu navigasi dashboard"
          >
            <button
              type="button"
              onClick={() => setMobileOpenFor(null)}
              aria-label="Tutup menu navigasi"
              className="absolute inset-0 bg-ink/40 backdrop-blur-sm"
            />
            <aside className="relative flex h-full w-80 max-w-[85vw] flex-col border-r-2 border-ink bg-white shadow-brutal-lg">
              <SidebarBody
                user={user}
                roleLabel={roleLabel}
                compact={false}
                onClose={closeMobile}
                onNavigate={closeMobile}
              />
            </aside>
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b-2 border-ink bg-paper">
            <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={openMobile}
                  aria-label="Buka menu navigasi"
                  aria-expanded={mobileOpen}
                  className={buttonStyles({
                    variant: "outline",
                    size: "icon",
                    className: "h-9 w-9 shrink-0 rounded-lg lg:hidden",
                  })}
                >
                  <Menu className="h-4 w-4" aria-hidden="true" />
                </button>

                <div className="lg:hidden">
                  <Logo href="/dashboard" />
                </div>
                <div className="hidden min-w-0 lg:block">
                  <p className="text-[10px] font-bold tracking-[0.2em] text-ink/40 uppercase">
                    Dashboard / {roleLabel}
                  </p>
                  <p className="truncate text-sm font-bold">
                    Selamat datang, {user.displayName}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 sm:gap-3">
                <div className="hidden min-w-0 items-center gap-2.5 rounded-full border-2 border-ink bg-white py-1 pr-3 pl-1 shadow-brutal-sm sm:flex">
                  <UserAvatar name={user.displayName} />
                  <div className="min-w-0">
                    <p className="max-w-40 truncate text-xs font-bold">
                      {user.displayName}
                    </p>
                    <p className="max-w-40 truncate font-mono text-[10px] text-ink/50">
                      {user.email}
                    </p>
                  </div>
                </div>

                <span className="sm:hidden">
                  <UserAvatar name={user.displayName} />
                </span>

                <form action="/api/auth/logout" method="post" className="lg:hidden">
                  <button
                    type="submit"
                    aria-label="Keluar"
                    className={buttonStyles({
                      variant: "outline",
                      size: "icon",
                      className: "h-9 w-9",
                    })}
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                  </button>
                </form>
              </div>
            </div>
          </header>

          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            {children}
          </main>

          <footer className="flex flex-col items-center justify-between gap-1 border-t-2 border-ink px-6 py-4 text-[11px] text-ink/45 sm:flex-row">
            <p className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              SIAKAD · RBAC · Anti-IDOR
            </p>
            <p>Tahap 4 — pengerasan production</p>
          </footer>
        </div>
      </div>
      <ToastViewport />
    </div>
  );
}
