import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  KeyRound,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";

import { LoginForm } from "@/components/auth/login-form";
import { Logo } from "@/components/brand/logo";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Masuk",
  description: "Masuk ke dashboard SIAKAD sesuai peran Anda.",
};

const demoAccounts = [
  { role: "Admin", email: "admin@siakad.test" },
  { role: "Dosen", email: "dosen@siakad.test", phone: "081200000101" },
  {
    role: "Mahasiswa #1",
    email: "mahasiswa1@siakad.test",
    phone: "081200000102",
  },
  {
    role: "Mahasiswa #2",
    email: "mahasiswa2@siakad.test",
    phone: "081200000103",
  },
  {
    role: "Orang Tua",
    email: "ortu@siakad.test",
    phone: "081234567890",
  },
];

const securityPoints = [
  "Sesi disimpan di cookie HttpOnly, bukan localStorage.",
  "Role diperiksa ulang ke database di setiap request.",
  "Akses Orang Tua diverifikasi lewat tabel ParentStudent.",
];

export default function LoginPage() {
  const showDemoAccounts = process.env.NODE_ENV !== "production";

  return (
    <div className="relative min-h-screen overflow-hidden bg-paper">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-grid opacity-60"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full border-2 border-ink bg-brand"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-40 -right-10 h-24 w-24 rotate-12 border-2 border-ink bg-lime shadow-brutal"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-10 left-1/2 h-32 w-32 -translate-x-1/2 rounded-full border-2 border-ink bg-white shadow-brutal-lg"
      />

      <div className="relative mx-auto flex min-h-screen w-full max-w-7xl flex-col px-5 py-6 sm:px-8">
        <header className="flex items-center justify-between gap-4">
          <Logo />
          <Link
            href="/"
            className={buttonStyles({ variant: "outline", size: "sm" })}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Beranda
          </Link>
        </header>

        <main className="grid flex-1 items-center gap-12 py-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20 lg:py-16">
          <section className="max-w-xl">
            <Badge variant="lime">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Portal RBAC
            </Badge>

            <h1 className="mt-6 font-display text-5xl leading-[0.95] tracking-tight text-balance sm:text-6xl lg:text-7xl">
              Masuk ke{" "}
              <span className="relative inline-block">
                <span className="relative z-10">ruang</span>
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-1 z-0 h-4 -rotate-1 bg-lime"
                />
              </span>{" "}
              akademik.
            </h1>

            <p className="mt-6 max-w-lg text-base leading-7 text-ink/70 sm:text-lg">
              Satu pintu untuk Admin, Dosen, Mahasiswa, dan Orang Tua. Setiap
              peran melihat hanya data yang menjadi haknya.
            </p>

            <ul className="mt-8 space-y-3">
              {securityPoints.map((point) => (
                <li key={point} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-lime shadow-brutal-sm">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span className="text-sm leading-6 text-ink/75">{point}</span>
                </li>
              ))}
            </ul>

            <div className="mt-8 inline-flex items-center gap-3 rounded-xl border-2 border-ink bg-white px-4 py-3 shadow-brutal-sm">
              <LockKeyhole className="h-5 w-5" aria-hidden="true" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider">
                  Sesi aman
                </p>
                <p className="font-mono text-[11px] text-ink/60">
                  HttpOnly · SameSite=Lax · 8 jam
                </p>
              </div>
            </div>
          </section>

          <section className="w-full max-w-md justify-self-center lg:justify-self-end">
            <Card className="overflow-hidden">
              <div className="border-b-2 border-ink bg-brand px-6 py-5 sm:px-8">
                <div className="flex items-center gap-2">
                  <KeyRound className="h-5 w-5" aria-hidden="true" />
                  <p className="text-xs font-bold uppercase tracking-[0.2em]">
                    Autentikasi
                  </p>
                </div>
                <h2 className="mt-2 font-display text-3xl leading-none">
                  Selamat datang.
                </h2>
                <p className="mt-2 text-sm font-medium text-ink/70">
                  Gunakan akun yang diberikan oleh Admin.
                </p>
              </div>

              <div className="p-6 sm:p-8">
                <LoginForm />

                <div className="mt-6 border-t-2 border-dashed border-ink/20 pt-5">
                  <p className="text-center text-xs leading-5 text-ink/55">
                    Belum memiliki akses? Pendaftaran publik dinonaktifkan.
                    Hubungi Admin untuk pembuatan akun dan penautan anak.
                  </p>
                </div>

                {showDemoAccounts ? (
                  <details className="group mt-5 rounded-xl border-2 border-ink bg-cream p-4 shadow-brutal-sm">
                    <summary className="cursor-pointer list-none text-xs font-bold uppercase tracking-wider">
                      Akun demo (development)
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
                          className="flex items-center justify-between gap-3 text-xs"
                        >
                          <span className="font-bold">{account.role}</span>
                          <span className="text-right">
                            <code className="block font-mono text-[11px] text-ink/65">
                              {account.email}
                            </code>
                            {account.phone ? (
                              <code className="block font-mono text-[10px] text-ink/45">
                                HP {account.phone}
                              </code>
                            ) : null}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-3 border-t-2 border-dashed border-ink/20 pt-2 text-[11px] leading-5 text-ink/55">
                      Password demo tersedia di <code>README.md</code>.
                    </p>
                  </details>
                ) : null}
              </div>
            </Card>
          </section>
        </main>
      </div>
    </div>
  );
}
