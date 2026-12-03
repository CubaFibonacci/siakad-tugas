import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldAlert } from "lucide-react";

import { Logo } from "@/components/brand/logo";
import { buttonStyles } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Akses ditolak",
};

export default function ForbiddenPage() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-paper">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-grid opacity-60"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full border-2 border-ink bg-brand"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-16 -left-10 h-28 w-28 rotate-12 border-2 border-ink bg-lime shadow-brutal"
      />

      <header className="relative mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-6 sm:px-8">
        <Logo />
        <Link
          href="/dashboard"
          className={buttonStyles({ variant: "outline", size: "sm" })}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Dashboard
        </Link>
      </header>

      <main className="relative mx-auto flex w-full max-w-3xl flex-1 items-center justify-center px-5 py-12">
        <div className="w-full rounded-3xl border-2 border-ink bg-white p-7 shadow-brutal-lg sm:p-12">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-ink bg-red-400 shadow-brutal-sm">
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
            </span>
            <p className="font-mono text-sm font-bold tracking-[0.2em] text-ink/50">
              403 / FORBIDDEN
            </p>
          </div>

          <h1 className="mt-6 font-display text-4xl leading-[0.95] tracking-tight sm:text-6xl">
            Akses ini bukan untuk peran Anda.
          </h1>

          <p className="mt-5 max-w-xl text-sm leading-7 text-ink/65 sm:text-base">
            Permintaan tidak diteruskan ke data peran lain. SIAKAD memeriksa
            sesi dan role di server — mengubah URL tidak akan membuka akses
            tambahan.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/dashboard"
              className={buttonStyles({ variant: "primary", size: "lg" })}
            >
              Kembali ke dashboard saya
            </Link>
            <Link
              href="/"
              className={buttonStyles({ variant: "outline", size: "lg" })}
            >
              Beranda
            </Link>
          </div>

          <div className="mt-8 rounded-xl border-2 border-ink bg-cream p-4 font-mono text-xs leading-6 text-ink/60 shadow-brutal-sm">
            <p>expected: role yang sesuai dengan rute</p>
            <p>actual: role sesi tidak cocok</p>
            <p className="mt-1 font-bold text-ink">result: 403 — data tidak dikirim</p>
          </div>
        </div>
      </main>
    </div>
  );
}
