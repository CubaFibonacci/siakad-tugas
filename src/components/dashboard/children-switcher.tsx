"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  GraduationCap,
  IdCard,
  LockKeyhole,
  Users,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export type ChildSummary = {
  id: string;
  nim: string;
  nik: string;
  nama: string;
  prodi: string;
  semester: number;
};

function InfoBlock({
  label,
  value,
  icon: Icon,
  mono = false,
}: {
  label: string;
  value: string;
  icon?: typeof IdCard;
  mono?: boolean;
}) {
  return (
    <div className="rounded-xl border-2 border-ink bg-cream p-3.5 shadow-brutal-sm">
      <dt className="flex items-center gap-1.5 text-[10px] font-bold tracking-wide text-ink/45 uppercase">
        {Icon ? <Icon className="h-3.5 w-3.5" aria-hidden="true" /> : null}
        {label}
      </dt>
      <dd
        className={
          mono
            ? "mt-1.5 font-mono text-sm font-bold"
            : "mt-1.5 text-sm font-bold"
        }
      >
        {value}
      </dd>
    </div>
  );
}

export function ChildrenSwitcher({ students }: { students: ChildSummary[] }) {
  const [selectedId, setSelectedId] = useState(students[0]?.id ?? "");
  const selected =
    students.find((student) => student.id === selectedId) ?? students[0];

  if (!selected) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {students.length > 1 ? (
          <div className="w-full max-w-sm">
            <label
              htmlFor="child-selector"
              className="mb-2 block text-sm font-bold"
            >
              Pilih anak
            </label>
            <div className="relative">
              <select
                id="child-selector"
                value={selected.id}
                onChange={(event) => setSelectedId(event.target.value)}
                className="h-11 w-full appearance-none rounded-xl border-2 border-ink bg-white px-3.5 pr-10 text-sm font-bold shadow-brutal-sm focus:outline-none focus:ring-2 focus:ring-brand focus:ring-offset-2 focus:ring-offset-paper"
              >
                {students.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.nama} — {student.nim}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2"
                aria-hidden="true"
              />
            </div>
          </div>
        ) : (
          <p className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-white px-3 py-1.5 text-xs font-bold shadow-brutal-sm">
            <LockKeyhole className="h-3.5 w-3.5" aria-hidden="true" />
            Akun ini hanya tertaut ke satu anak
          </p>
        )}

        <Badge variant="purple">
          <Users className="h-3.5 w-3.5" aria-hidden="true" />
          {students.length} anak tertaut
        </Badge>
      </div>

      <Card className="overflow-hidden" aria-live="polite">
        <div className="flex flex-wrap items-center gap-3 border-b-2 border-ink bg-lime/40 p-5 sm:p-6">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-ink bg-white font-display text-lg shadow-brutal-sm">
            {selected.nama.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold tracking-[0.2em] text-ink/45 uppercase">
              Profil anak
            </p>
            <h2 className="truncate font-display text-2xl leading-tight">
              {selected.nama}
            </h2>
            <p className="flex items-center gap-1.5 text-xs font-medium text-ink/60">
              <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
              {selected.prodi} · Semester {selected.semester}
            </p>
          </div>
          <Badge variant="lime">Read-only</Badge>
        </div>

        <div className="p-5 sm:p-6">
          <dl className="grid gap-4 sm:grid-cols-2">
            <InfoBlock
              label="NIM"
              value={selected.nim}
              icon={IdCard}
              mono
            />
            <InfoBlock
              label="NIK"
              value={selected.nik}
              icon={LockKeyhole}
              mono
            />
            <InfoBlock
              label="Program studi"
              value={selected.prodi}
              icon={GraduationCap}
            />
            <InfoBlock
              label="Semester"
              value={String(selected.semester)}
              icon={GraduationCap}
            />
          </dl>

          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href={`/dashboard/ortu/nilai?anak=${encodeURIComponent(selected.id)}`}
              className={buttonStyles({ variant: "primary", size: "sm" })}
            >
              Lihat nilai
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href={`/dashboard/ortu/perilaku?anak=${encodeURIComponent(selected.id)}`}
              className={buttonStyles({ variant: "secondary", size: "sm" })}
            >
              Lihat perilaku
            </Link>
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-xl border-2 border-ink bg-cream p-3.5 text-xs leading-5 text-ink/65">
            <LockKeyhole
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <p>
              Data anak ditampilkan dari relasi <strong>ParentStudent</strong>{" "}
              yang sudah diverifikasi server. Mengubah URL tidak akan membuka
              data mahasiswa lain.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
