import { LogOut, LockKeyhole, ShieldCheck } from "lucide-react";

import { Logo } from "@/components/brand/logo";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import type { SessionUser } from "@/lib/auth/session";
import { ROLE_LABELS } from "@/lib/auth/roles";

import { DashboardNav } from "./dashboard-nav";

function UserAvatar({ name }: { name: string }) {
  const initial = name.trim().charAt(0).toUpperCase() || "?";

  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-lime font-display text-sm shadow-brutal-sm">
      {initial}
    </span>
  );
}

export function DashboardShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  const roleLabel = ROLE_LABELS[user.role];

  return (
    <div className="min-h-screen bg-paper">
      <div className="mx-auto flex min-h-screen w-full max-w-[1600px]">
        <aside className="sticky top-0 hidden h-screen w-72 shrink-0 flex-col border-r-2 border-ink bg-white lg:flex">
          <div className="border-b-2 border-ink p-5">
            <Logo href="/dashboard" />
            <div className="mt-4 flex items-center justify-between gap-2">
              <Badge variant="purple">{roleLabel}</Badge>
              <span className="font-mono text-[10px] text-ink/45">
                SESI AKTIF
              </span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            <p className="mb-3 px-3 text-[10px] font-bold tracking-[0.2em] text-ink/40 uppercase">
              Menu utama
            </p>
            <DashboardNav role={user.role} />
          </div>

          <div className="border-t-2 border-ink p-4">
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

            <form action="/api/auth/logout" method="post" className="mt-3">
              <button
                type="submit"
                className={buttonStyles({
                  variant: "outline",
                  size: "sm",
                  className: "w-full",
                })}
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Keluar
              </button>
            </form>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b-2 border-ink bg-paper/95 backdrop-blur">
            <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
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

          <div className="border-b-2 border-ink bg-white px-4 py-3 lg:hidden">
            <DashboardNav role={user.role} orientation="horizontal" />
          </div>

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
    </div>
  );
}
