import type { Metadata } from "next";
import { NotebookPen, ShieldCheck, Sparkles, TriangleAlert } from "lucide-react";

import {
  BEHAVIOR_CATEGORY_LABELS,
  BehaviorTable,
} from "@/components/academic/behavior-table";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireRole } from "@/lib/auth/session";
import { getBehaviorForStudent } from "@/lib/data/academic";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Perilaku Saya",
};

export const instant = false;

export default async function MahasiswaBehaviorPage() {
  const user = await requireRole("MAHASISWA");

  const student = await prisma.student.findUnique({
    where: { userId: user.id },
    select: { id: true, nim: true, nama: true },
  });

  if (!student) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Mahasiswa · Perilaku"
          title="Profil mahasiswa tidak ditemukan."
          description="Akun ini belum memiliki profil Student."
        />
        <Alert variant="error">
          Hubungi Admin untuk melengkapi profil mahasiswa.
        </Alert>
      </div>
    );
  }

  const logs = await getBehaviorForStudent(student.id);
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
        eyebrow="Mahasiswa · Perilaku"
        title="Catatan perilaku Anda."
        description={`Riwayat perilaku untuk ${student.nama} (${student.nim}). Catatan hanya dapat dibuat dan diubah oleh dosen.`}
        action={
          <Badge variant="lime">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Read-only
          </Badge>
        }
      />

      <section
        aria-label="Ringkasan perilaku"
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
          <CardTitle>Riwayat catatan</CardTitle>
          <CardDescription>
            Catatan diurutkan dari yang terbaru. Hubungi dosen terkait jika ada
            catatan yang perlu diklarifikasi.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <BehaviorTable logs={logs} />
        </CardContent>
      </Card>
    </div>
  );
}
