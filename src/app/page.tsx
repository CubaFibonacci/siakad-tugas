import type { Metadata } from "next";
import Link from "next/link";
import {
  BookOpen,
  Check,
  GraduationCap,
  KeyRound,
  LockKeyhole,
  ShieldCheck,
  UserRound,
  Users,
} from "lucide-react";

import { LoginForm } from "@/components/auth/login-form";
import { Logo } from "@/components/brand/logo";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "SIAKAD — Masuk",
  description:
    "Masuk ke SIAKAD sebagai Admin, Dosen, Mahasiswa, atau Orang Tua. Satu pintu, hak akses berbeda.",
};

const roles = [
  { label: "Admin", icon: Users },
  { label: "Dosen", icon: BookOpen },
  { label: "Mahasiswa", icon: GraduationCap },
  { label: "Orang Tua", icon: UserRound },
];

const demoAccounts = [
  { role: "Admin", email: "admin@siakad.test", password: "Admin#2026" },
  { role: "Dosen", email: "dosen@siakad.test", password: "Dosen#2026" },
  {
    role: "Mahasiswa",
    email: "mahasiswa1@siakad.test",
    password: "Mhs1#2026",
  },
  { role: "Orang Tua", email: "ortu@siakad.test", password: "Ortu#2026" },
];

const assurances = [
  "Cookie HttpOnly, bukan localStorage",
  "Role diverifikasi ulang ke database",
  "Orang tua hanya melihat anak tertaut",
];

export default function Home() {
  const showDemoAccounts = process.env.NODE_ENV !== "production";

  return (
    <div className="relative min-h-screen overflow-hidden bg-paper">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-grid opacity-50"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -right-28 h-72 w-72 rounded-full border-2 border-ink bg-brand"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-16 -left-12 h-40 w-40 rotate-12 border-2 border-ink bg-lime shadow-brutal"
      />

      <div className="relative mx-auto flex min-h-screen w-full max-w-6xl flex-col px-5 py-6 sm:px-8">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <Logo />
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="hidden sm:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Portal resmi
            </Badge>
            <Link
              href="#login"
              className="text-xs font-bold text-ink/60 underline decoration-dotted underline-offset-4 hover:text-ink"
            >
              Masuk
            </Link>
          </div>
        </header>

        <main className="grid flex-1 items-center gap-8 py-8 lg:grid-cols-[0.95fr_1.05fr] lg:gap-14 lg:py-12">
          <section className="order-2 max-w-xl lg:order-1">
            <Badge variant="lime">
              <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
              Sistem Informasi Akademik
            </Badge>

            <h1 className="mt-5 font-display text-4xl leading-[0.94] tracking-tight text-balance sm:text-5xl lg:text-6xl">
              Satu portal untuk{" "}
              <span className="relative inline-block">
                <span className="relative z-10">empat peran</span>
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-1 z-0 h-3 -rotate-1 bg-brand sm:h-4"
                />
              </span>
              .
            </h1>

            <p className="mt-5 max-w-lg text-sm leading-7 text-ink/65 sm:text-base">
              Masuk sekali, langsung menuju dashboard sesuai role. Admin
              mengelola data, Dosen mengampu kelas, Mahasiswa memantau
              akademik, dan Orang Tua mengikuti perkembangan anak yang tertaut.
            </p>

            <div className="mt-6 flex flex-wrap gap-2">
              {roles.map((role) => {
                const Icon = role.icon;
                return (
                  <span
                    key={role.label}
                    className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-white px-3 py-1.5 text-xs font-bold shadow-brutal-sm"
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    {role.label}
                  </span>
                );
              })}
            </div>

            <ul className="mt-7 grid gap-2.5 sm:grid-cols-2">
              {assurances.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2 text-xs leading-5 font-medium text-ink/65"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-lime">
                    <Check className="h-3 w-3" aria-hidden="true" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>

            <div className="mt-7 flex items-center gap-3 rounded-xl border-2 border-ink bg-ink p-3.5 text-white shadow-brutal">
              <LockKeyhole className="h-5 w-5 shrink-0 text-lime" aria-hidden="true" />
              <p className="text-[11px] leading-5 text-white/70">
                Akses data diverifikasi di server. Mengubah URL tidak membuka
                data peran lain.
              </p>
            </div>
          </section>

          <section
            id="login"
            className="order-1 w-full max-w-md scroll-mt-6 justify-self-center lg:order-2 lg:justify-self-end"
          >
            <Card className="overflow-hidden">
              <div className="border-b-2 border-ink bg-brand px-6 py-5 sm:px-7">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-[10px] font-bold tracking-[0.2em] uppercase">
                    <KeyRound className="h-4 w-4" aria-hidden="true" />
                    Autentikasi
                  </span>
                  <span className="rounded-full border-2 border-ink bg-white px-2 py-0.5 font-mono text-[10px] font-bold">
                    RBAC / 04
                  </span>
                </div>
                <h2 className="mt-2 font-display text-3xl leading-none">
                  Selamat datang.
                </h2>
                <p className="mt-2 text-sm font-medium text-ink/70">
                  Masuk dengan akun yang diberikan Admin.
                </p>
              </div>

              <div className="p-6 sm:p-7">
                <LoginForm />

                <p className="mt-5 border-t-2 border-dashed border-ink/20 pt-4 text-center text-[11px] leading-5 text-ink/50">
                  Tidak ada pendaftaran publik. Hubungi Admin untuk pembuatan
                  akun dan penautan orang tua.
                </p>

                {showDemoAccounts ? (
                  <details className="group mt-4 rounded-xl border-2 border-ink bg-cream p-3.5 shadow-brutal-sm">
                    <summary className="cursor-pointer list-none text-[11px] font-bold tracking-wider uppercase">
                      Akun demo lokal
                      <span className="float-right text-ink/50 group-open:hidden">
                        +
                      </span>
                      <span className="float-right hidden text-ink/50 group-open:inline">
                        −
                      </span>
                    </summary>
                    <ul className="mt-3 space-y-2">
                      {demoAccounts.map((account) => (
                        <li
                          key={account.email}
                          className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]"
                        >
                          <span className="font-bold">{account.role}</span>
                          <span className="font-mono text-ink/60">
                            {account.email}
                          </span>
                          <code className="rounded border border-ink/20 bg-white px-1.5 py-0.5 font-mono text-[10px]">
                            {account.password}
                          </code>
                        </li>
                      ))}
                    </ul>
                  </details>
                ) : null}
              </div>
            </Card>
          </section>
        </main>

        <footer className="flex flex-col items-center justify-between gap-1 border-t-2 border-ink/15 pt-4 text-[11px] text-ink/40 sm:flex-row">
          <p>SIAKAD · RBAC · Anti-IDOR</p>
          <p className="font-mono">Next.js · Prisma · PostgreSQL</p>
        </footer>
      </div>
    </div>
  );
}
