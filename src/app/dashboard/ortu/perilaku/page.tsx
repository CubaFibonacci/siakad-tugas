import type { Metadata } from "next";
import Link from "next/link";
import {
  LockKeyhole,
  NotebookPen,
  ShieldAlert,
  Sparkles,
  TriangleAlert,
} from "lucide-react";

import {
  BEHAVIOR_CATEGORY_LABELS,
  BehaviorTable,
} from "@/components/academic/behavior-table";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { OrtuChildNav } from "@/components/ortu/ortu-child-nav";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireRole } from "@/lib/auth/session";
import { getBehaviorForStudent } from "@/lib/data/academic";
import { resolveOrtuChild } from "@/lib/data/ortu";

export const metadata: Metadata = {
  title: "Perilaku Anak",
};

export const instant = false;

export default async function OrtuBehaviorPage({
  searchParams,
}: {
  searchParams: Promise<{ anak?: string | string[] }>;
}) {
  const user = await requireRole("ORTU");

  if (!user.parentId) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Orang tua · Perilaku"
          title="Profil orang tua tidak ditemukan."
          description="Akun ini belum memiliki profil Parent."
        />
        <Alert variant="error">
          Hubungi Admin untuk melengkapi profil dan tautan anak.
        </Alert>
      </div>
    );
  }

  const params = await searchParams;
  const requested =
    typeof params.anak === "string" ? params.anak.trim() : undefined;

  const resolution = await resolveOrtuChild(
    user.parentId,
    user.id,
    requested || undefined,
  );

  if (resolution.children.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Orang tua · Perilaku"
          title="Belum ada anak tertaut."
          description="Akses hanya diberikan setelah Admin menautkan akun ini ke mahasiswa."
        />
        <Alert variant="info">
          Hubungi Admin untuk melakukan penautan. Penautan tidak dapat
          dilakukan sendiri dari akun orang tua.
        </Alert>
      </div>
    );
  }

  if (resolution.denied || !resolution.selected) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Orang tua · Perilaku"
          title="Akses ke mahasiswa ini ditolak."
          description="Parameter anak pada URL tidak cocok dengan relasi ParentStudent yang terverifikasi untuk akun Anda."
          action={<Badge variant="danger">403</Badge>}
        />

        <Card className="border-ink bg-red-100">
          <CardHeader>
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              <CardTitle>Permintaan tidak diteruskan.</CardTitle>
            </div>
            <CardDescription>
              Server memverifikasi relasi sebelum mengambil data. Mengganti
              parameter URL tidak membuka akses ke mahasiswa lain.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/dashboard/ortu/perilaku"
              className={buttonStyles({ variant: "primary" })}
            >
              Kembali ke anak yang tertaut
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const selected = resolution.selected;
  const logs = await getBehaviorForStudent(selected.id);
  const counts = logs.reduce(
    (total, log) => {
      total[log.kategori] += 1;
      return total;
    },
    { POSITIF: 0, PELANGGARAN: 0, CATATAN: 0 },
  );

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Orang tua · Perilaku"
        title={`Perilaku ${selected.nama}.`}
        description="Catatan perilaku dari dosen, ditampilkan read-only untuk anak yang tertaut dengan akun Anda."
        action={
          <Badge variant="lime">
            <LockKeyhole className="h-3.5 w-3.5" aria-hidden="true" />
            Read-only
          </Badge>
        }
      />

      <OrtuChildNav
        students={resolution.children}
        activeId={selected.id}
        basePath="/dashboard/ortu/perilaku"
      />

      <section
        aria-label="Ringkasan perilaku anak"
        className="grid gap-4 sm:grid-cols-3"
      >
        <StatCard
          label={BEHAVIOR_CATEGORY_LABELS.POSITIF}
          value={counts.POSITIF}
          icon={Sparkles}
          accent="lime"
          hint="Apresiasi dosen"
        />
        <StatCard
          label={BEHAVIOR_CATEGORY_LABELS.CATATAN}
          value={counts.CATATAN}
          icon={NotebookPen}
          accent="purple"
          hint="Catatan umum"
        />
        <StatCard
          label={BEHAVIOR_CATEGORY_LABELS.PELANGGARAN}
          value={counts.PELANGGARAN}
          icon={TriangleAlert}
          accent="cream"
          hint="Perlu perhatian"
        />
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Riwayat perilaku</CardTitle>
          <CardDescription>
            {selected.nim} · {selected.prodi}. Catatan diurutkan dari yang
            terbaru.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <BehaviorTable logs={logs} />
        </CardContent>
      </Card>
    </div>
  );
}
