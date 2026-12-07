import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  UserRoundX,
} from "lucide-react";

import {
  ChildrenSwitcher,
  type ChildSummary,
} from "@/components/dashboard/children-switcher";
import { PageHeader } from "@/components/dashboard/page-header";
import { ImportantNotifications } from "@/components/ortu/important-notifications";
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
import { getImportantNotifications } from "@/lib/data/learning";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Dashboard Orang Tua",
};

export const instant = false;

export default async function OrangTuaDashboardPage() {
  const user = await requireRole("ORTU");

  const parent = await prisma.parent.findUnique({
    where: { userId: user.id },
    select: {
      id: true,
      nama: true,
      noHp: true,
      children: {
        orderBy: { createdAt: "asc" },
        select: {
          student: {
            select: {
              id: true,
              nim: true,
              nik: true,
              nama: true,
              prodi: true,
              semester: true,
            },
          },
        },
      },
    },
  });

  if (!parent) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Orang tua workspace"
          title="Profil orang tua tidak ditemukan."
          description="Akun ini memiliki role ORTU, tetapi belum memiliki profil Parent."
        />
        <Alert variant="error">
          Hubungi Admin untuk melengkapi profil dan tautan anak.
        </Alert>
      </div>
    );
  }

  const children: ChildSummary[] = parent.children.map(
    (link) => link.student,
  );
  const notifications = children[0]
    ? await getImportantNotifications(children[0].id, {
        childId: children[0].id,
      })
    : [];

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Orang tua workspace"
        title={`Halo, ${parent.nama}.`}
        description="Pantau data akademik anak Anda. Akses bersifat baca saja dan dibatasi ketat pada anak yang tertaut."
        action={<Badge variant="lime">Read-only</Badge>}
      />

      <Card className="border-ink bg-lime p-5 shadow-brutal sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-white shadow-brutal-sm">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-lg leading-tight">
                Akses terverifikasi.
              </p>
              <p className="mt-1 max-w-2xl text-xs leading-5 text-ink/70 sm:text-sm">
                Akun ini terhubung ke {children.length} mahasiswa melalui tabel
                ParentStudent. Data mahasiswa lain tidak dapat diakses dari akun
                ini.
              </p>
            </div>
          </div>
          <Badge variant="dark" className="shrink-0">
            <LockKeyhole className="h-3.5 w-3.5" aria-hidden="true" />
            Scoped access
          </Badge>
        </div>
      </Card>

      {children.length > 0 ? (
        <ImportantNotifications
          notifications={notifications}
          childName={children[0].nama}
        />
      ) : null}

      {children.length === 0 ? (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <UserRoundX className="h-5 w-5" aria-hidden="true" />
              <CardTitle>Belum ada anak tertaut.</CardTitle>
            </div>
            <CardDescription>
              Admin belum menautkan akun ini ke mahasiswa mana pun. Penautan
              tidak dapat dilakukan sendiri.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Alert variant="info">
              Hubungi Admin untuk melakukan penautan melalui dashboard Admin.
            </Alert>
          </CardContent>
        </Card>
      ) : (
        <ChildrenSwitcher students={children} />
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
              <CardTitle className="text-lg">Rekap nilai</CardTitle>
            </div>
            <CardDescription>
              Tabel nilai lengkap per semester untuk anak yang sedang dipilih.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/dashboard/ortu/nilai"
              className={buttonStyles({ variant: "primary" })}
            >
              Lihat nilai anak
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <p className="mt-3 text-xs leading-5 text-ink/55">
              Endpoint nilai memanggil{" "}
              <code className="font-mono text-ink">
                verifyParentAccess(parentUserId, studentId)
              </code>{" "}
              sebelum mengambil data.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
              <CardTitle className="text-lg">Catatan perilaku</CardTitle>
            </div>
            <CardDescription>
              Riwayat positif, pelanggaran, dan catatan dari dosen — read-only.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/dashboard/ortu/perilaku"
              className={buttonStyles({ variant: "secondary" })}
            >
              Lihat perilaku anak
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <p className="mt-3 text-xs leading-5 text-ink/55">
              Data perilaku melewati pengecekan kepemilikan yang sama. Tidak
              ada endpoint yang hanya mengandalkan{" "}
              <code className="font-mono text-ink">studentId</code> dari URL.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
