import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Check,
  Database,
  Fingerprint,
  GraduationCap,
  Layers,
  Link2,
  LockKeyhole,
  ShieldAlert,
  ShieldCheck,
  UserRound,
  Users,
} from "lucide-react";

import { Logo } from "@/components/brand/logo";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import PixelSwap from "@/components/ui/pixel-swap";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "SIAKAD — Sistem Informasi Akademik",
  description:
    "Sistem Informasi Akademik dengan RBAC dan isolasi data ketat untuk Admin, Dosen, Mahasiswa, dan Orang Tua.",
};

const roles = [
  {
    number: "01",
    name: "Admin",
    description:
      "Kelola akun, tautkan orang tua ke mahasiswa, dan pantau seluruh data akademik.",
    access: "Akses penuh",
    icon: Users,
    accent: "bg-brand",
    badge: "purple" as const,
  },
  {
    number: "02",
    name: "Dosen",
    description:
      "Lihat mahasiswa, input nilai, dan catat perilaku atas nama dosen yang login.",
    access: "Kelola nilai",
    icon: BookOpen,
    accent: "bg-lime",
    badge: "lime" as const,
  },
  {
    number: "03",
    name: "Mahasiswa",
    description:
      "Lihat profil, transkrip nilai, dan catatan perilaku pribadi secara read-only.",
    access: "Data sendiri",
    icon: GraduationCap,
    accent: "bg-white",
    badge: "white" as const,
  },
  {
    number: "04",
    name: "Orang Tua",
    description:
      "Pantau perkembangan anak yang tertaut resmi. Tidak dapat melihat anak lain.",
    access: "Anak sendiri",
    icon: UserRound,
    accent: "bg-cream",
    badge: "outline" as const,
  },
];

const securityChecks = [
  {
    icon: Fingerprint,
    title: "Identitas dari sesi",
    description:
      "userId selalu diambil dari JWT terverifikasi, bukan dari body atau URL.",
  },
  {
    icon: Link2,
    title: "Kepemilikan dicek ulang",
    description:
      "Setiap akses Orang Tua melewati tabel ParentStudent sebelum data dikirim.",
  },
  {
    icon: ShieldAlert,
    title: "Gagal berarti 403",
    description:
      "Tidak ada tautan, tidak ada data. Respons tidak membocorkan keberadaan anak lain.",
  },
];

const tickerItems = [
  "RBAC 4 PERAN",
  "ANTI-IDOR",
  "HTTPONLY COOKIE",
  "PARENT-STUDENT CHECK",
  "403 FORBIDDEN",
  "POSTGRESQL / SUPABASE",
];

export default function Home() {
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
        className="pointer-events-none absolute top-64 -left-16 h-28 w-28 rotate-12 border-2 border-ink bg-lime shadow-brutal"
      />

      <header className="relative border-b-2 border-ink bg-paper/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Logo />

          <div className="flex items-center gap-3">
            <Badge variant="lime" className="hidden sm:inline-flex">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ink opacity-40" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-ink" />
              </span>
              Tahap 2 selesai
            </Badge>

            <Link
              href="/login"
              className={buttonStyles({ variant: "primary", size: "md" })}
            >
              Masuk
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <div
        aria-hidden="true"
        className="relative overflow-hidden border-b-2 border-ink bg-ink py-2.5 text-white"
      >
        <div className="animate-marquee flex w-max items-center gap-6 whitespace-nowrap">
          {[...tickerItems, ...tickerItems].map((item, index) => (
            <span
              key={`${item}-${index}`}
              className="flex items-center gap-6 font-mono text-[11px] font-bold tracking-[0.18em]"
            >
              {item}
              <span className="h-1.5 w-1.5 rounded-full bg-lime" />
            </span>
          ))}
        </div>
      </div>

      <main className="relative mx-auto w-full max-w-7xl px-5 sm:px-8">
        <section className="grid items-center gap-12 py-14 lg:grid-cols-[1.08fr_0.92fr] lg:gap-16 lg:py-20">
          <div>
            <Badge variant="purple">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Sistem Informasi Akademik
            </Badge>

            <h1 className="mt-6 font-display text-[2.9rem] leading-[0.92] tracking-tight text-balance sm:text-6xl lg:text-7xl">
              Satu kampus.{" "}
              <span className="relative inline-block">
                <span className="relative z-10">Empat peran.</span>
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-1.5 z-0 h-4 -rotate-1 bg-lime"
                />
              </span>{" "}
              Nol kebocoran data.
            </h1>

            <p className="mt-6 max-w-xl text-base leading-7 text-ink/70 sm:text-lg">
              SIAKAD memisahkan data setiap peran di level server. Akun Orang
              Tua hanya bisa membaca anak yang tertaut resmi — mengubah URL
              tidak akan membuka akses tambahan.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/login"
                className={buttonStyles({ variant: "primary", size: "lg" })}
              >
                Masuk ke dashboard
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="#peran"
                className={buttonStyles({ variant: "outline", size: "lg" })}
              >
                <Layers className="h-4 w-4" aria-hidden="true" />
                Lihat pembagian peran
              </Link>
            </div>

            <ul className="mt-8 grid gap-2.5 sm:grid-cols-2">
              {[
                "Cookie HttpOnly, bukan localStorage",
                "Role dicek ulang ke database",
                "Akses ortu lewat ParentStudent",
                "Tidak ada pendaftaran publik",
              ].map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-2.5 text-sm font-medium text-ink/70"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-lime">
                    <Check className="h-3 w-3" aria-hidden="true" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative">
            <PixelSwap
              firstContent={
                <div className="flex h-full w-full flex-col justify-between bg-white text-ink">
                  <div className="flex items-center justify-between gap-3 border-b-2 border-ink bg-ink px-4 py-3 text-white sm:px-6">
                    <div className="flex items-center gap-2">
                      <ShieldCheck
                        className="h-4 w-4 text-lime"
                        aria-hidden="true"
                      />
                      <p className="font-mono text-[10px] font-bold tracking-[0.2em] uppercase">
                        Akses terverifikasi
                      </p>
                    </div>
                    <span className="rounded-full border border-ink bg-lime px-2.5 py-0.5 font-mono text-[10px] font-bold text-ink">
                      200 OK
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4 sm:p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-mono text-[10px] font-bold tracking-[0.2em] text-ink/45 uppercase">
                          ParentStudent
                        </p>
                        <p className="mt-1 font-display text-2xl leading-none sm:text-3xl">
                          Anak tertaut.
                        </p>
                      </div>
                      <span className="rounded-lg border-2 border-ink bg-brand px-2.5 py-1 font-mono text-xs font-bold shadow-brutal-sm">
                        R1-5A
                      </span>
                    </div>

                    <div className="rounded-xl border-2 border-ink bg-cream p-3 font-mono text-[11px] leading-5 shadow-brutal-sm sm:p-3.5 sm:leading-6">
                      <p className="text-ink/45">
                        {"// tautan resmi ditemukan"}
                      </p>
                      <p className="font-bold">
                        verifyParentAccess(userId, studentId)
                      </p>
                      <p className="text-ink/70">
                        → true · <span className="font-bold text-ink">Data dikirim</span>
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t-2 border-dashed border-ink/15 pt-3 font-mono text-[10px] text-ink/55 sm:text-[11px]">
                      <span>JWT · HttpOnly · RBAC</span>
                      <span className="font-bold text-ink">
                        Arahkan kursor →
                      </span>
                    </div>
                  </div>
                </div>
              }
              secondContent={
                <div className="flex h-full w-full flex-col justify-between bg-ink text-white">
                  <div className="flex items-center justify-between gap-3 border-b-2 border-ink bg-lime px-4 py-3 text-ink sm:px-6">
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                      <p className="font-mono text-[10px] font-bold tracking-[0.2em] uppercase">
                        Proteksi Anti-IDOR
                      </p>
                    </div>
                    <span className="rounded-full bg-ink px-2.5 py-0.5 font-mono text-[10px] font-bold text-lime">
                      403 FORBIDDEN
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4 sm:p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-mono text-[10px] font-bold tracking-[0.2em] text-white/50 uppercase">
                          Isolasi server
                        </p>
                        <p className="mt-1 font-display text-2xl leading-none sm:text-3xl">
                          Akses ditolak.
                        </p>
                      </div>
                      <span className="rounded-lg border-2 border-white/25 bg-brand px-2.5 py-1 font-mono text-xs font-bold text-ink">
                        403
                      </span>
                    </div>

                    <div className="rounded-xl border border-white/20 bg-white/10 p-3 font-mono text-[11px] leading-5 sm:p-3.5 sm:leading-6">
                      <p className="text-white/50">
                        {"// ditolak sebelum data diambil"}
                      </p>
                      <p className="font-bold text-lime">
                        verifyParentAccess(userId, otherId)
                      </p>
                      <p className="text-white/80">
                        → false · <span className="font-bold text-white">403</span>
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-dashed border-white/20 pt-3 font-mono text-[10px] text-white/60 sm:text-[11px]">
                      <span>Tidak ada kebocoran data</span>
                      <span className="font-bold text-lime">TERBLOKIR</span>
                    </div>
                  </div>
                </div>
              }
              pattern="random"
              pixelSize={54}
              pixelRadius={0}
              duration={370}
              pixelDuration={350}
              randomness={0.2}
              bounce={0.3}
              trigger="hover"
              aspectRatio="4 / 3"
              className="border-2 border-ink bg-white shadow-brutal"
              style={{ borderRadius: 18 }}
              pixelScale={0.23}
            />
          </div>
        </section>

        <section id="peran" className="scroll-mt-8 pb-16 sm:pb-20">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <Badge variant="lime">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                Empat peran
              </Badge>
              <h2 className="mt-4 font-display text-4xl leading-[0.95] tracking-tight text-balance sm:text-5xl">
                Satu sumber kebenaran, hak akses berbeda.
              </h2>
              <p className="mt-3 text-sm leading-6 text-ink/60 sm:text-base">
                Hak akses ditentukan dari sesi yang terverifikasi dan dicek
                ulang ke database pada setiap request.
              </p>
            </div>
            <span className="font-mono text-[11px] text-ink/40">
              RBAC_MATRIX / 04_ROLES
            </span>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {roles.map((role) => {
              const Icon = role.icon;

              return (
                <Card
                  key={role.name}
                  className={cn(
                    "group relative flex flex-col overflow-hidden p-5 transition-transform duration-150 hover:-translate-y-1 hover:shadow-brutal-lg",
                    role.accent,
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-ink bg-white shadow-brutal-sm transition-transform group-hover:-rotate-6">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-xs font-bold text-ink/35">
                      {role.number}
                    </span>
                  </div>

                  <h3 className="mt-4 font-display text-2xl leading-none">
                    {role.name}
                  </h3>
                  <p className="mt-2 flex-1 text-xs leading-5 font-medium text-ink/65">
                    {role.description}
                  </p>

                  <div className="mt-4 border-t-2 border-ink/15 pt-3">
                    <Badge variant={role.badge}>{role.access}</Badge>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>

        <section className="pb-16 sm:pb-20">
          <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
            <Card className="bg-ink p-6 text-white sm:p-8">
              <div className="flex items-center gap-2">
                <LockKeyhole className="h-5 w-5 text-lime" aria-hidden="true" />
                <p className="font-mono text-[10px] font-bold tracking-[0.22em] text-white/50 uppercase">
                  Security model
                </p>
              </div>
              <h2 className="mt-4 font-display text-3xl leading-[0.95] sm:text-4xl">
                URL tidak pernah dipercaya.
              </h2>
              <p className="mt-3 max-w-md text-sm leading-6 text-white/60">
                Parameter seperti <code className="font-mono">studentId</code>{" "}
                hanya dipakai setelah kepemilikan diverifikasi. Semua kegagalan
                berakhir pada 403, bukan data kosong yang membocorkan keberadaan
                record.
              </p>

              <div className="mt-6 space-y-3">
                {securityChecks.map((item) => {
                  const Icon = item.icon;

                  return (
                    <div
                      key={item.title}
                      className="flex gap-3 rounded-xl border border-white/15 bg-white/5 p-3.5"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-lime/40 bg-lime/15">
                        <Icon className="h-4 w-4 text-lime" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-xs font-bold">{item.title}</p>
                        <p className="mt-0.5 text-[11px] leading-5 text-white/55">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card className="overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b-2 border-ink bg-lime px-5 py-3.5 sm:px-6">
                <div className="flex items-center gap-2">
                  <Database className="h-4 w-4" aria-hidden="true" />
                  <p className="font-mono text-[10px] font-bold tracking-[0.2em] uppercase">
                    Alur otorisasi
                  </p>
                </div>
                <span className="rounded-full border-2 border-ink bg-white px-2 py-0.5 font-mono text-[10px] font-bold">
                  server-only
                </span>
              </div>

              <div className="p-5 sm:p-6">
                <ol className="space-y-3">
                  {[
                    ["01", "Sesi diverifikasi", "JWT HS256 dari cookie HttpOnly"],
                    ["02", "Role dicek ulang", "Role database harus sama dengan klaim"],
                    ["03", "Kepemilikan dicari", "Parent.userId → ParentStudent"],
                    ["04", "Data dikirim", "Hanya jika tautan ditemukan"],
                  ].map(([number, title, description]) => (
                    <li
                      key={number}
                      className="flex items-start gap-3 rounded-xl border-2 border-ink bg-cream p-3.5 shadow-brutal-sm"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-white font-mono text-[10px] font-bold">
                        {number}
                      </span>
                      <div>
                        <p className="text-sm font-bold">{title}</p>
                        <p className="mt-0.5 font-mono text-[11px] text-ink/55">
                          {description}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>

                <div className="mt-5 rounded-xl border-2 border-dashed border-ink/25 bg-white p-4">
                  <p className="font-mono text-[11px] leading-6 text-ink/60">
                    <span className="text-ink/35">{"// bukan begini"}</span>
                    <br />
                    <span className="text-red-600 line-through">
                      getStudent(req.query.studentId)
                    </span>
                    <br />
                    <span className="text-ink/35">{"// tetapi begini"}</span>
                    <br />
                    <span className="font-bold">
                      getStudent(session.userId, studentId)
                    </span>
                  </p>
                </div>
              </div>
            </Card>
          </div>
        </section>

        <section className="pb-16 sm:pb-20">
          <div className="relative overflow-hidden rounded-3xl border-2 border-ink bg-brand p-6 shadow-brutal-lg sm:p-10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-10 -right-10 h-40 w-40 rounded-full border-2 border-ink bg-lime"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-12 left-1/3 h-28 w-28 rotate-12 border-2 border-ink bg-white"
            />

            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl">
                <p className="font-mono text-[10px] font-bold tracking-[0.22em] uppercase">
                  Siap digunakan
                </p>
                <h2 className="mt-2 font-display text-4xl leading-[0.95] tracking-tight text-balance sm:text-5xl">
                  Masuk sesuai peran Anda.
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-6 text-ink/70">
                  Akun dibuat dan ditautkan oleh Admin. Tidak ada pendaftaran
                  publik, tidak ada self-linking.
                </p>
              </div>

              <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
                <Link
                  href="/login"
                  className={buttonStyles({ variant: "dark", size: "lg" })}
                >
                  Buka halaman login
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative border-t-2 border-ink bg-white">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="flex items-center gap-3">
            <Logo />
            <span className="hidden h-5 w-px bg-ink/20 sm:block" />
            <p className="hidden text-xs text-ink/50 sm:block">
              RBAC · Anti-IDOR · Read-only untuk Orang Tua
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-ink/45">
            <span>Next.js 16</span>
            <span>Prisma</span>
            <span>PostgreSQL / Supabase</span>
            <span className="rounded-full border border-ink/20 px-2 py-0.5">
              Tahap 2
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
