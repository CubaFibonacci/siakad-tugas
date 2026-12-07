import Link from "next/link";
import { LockKeyhole, ShieldAlert, UserRoundX } from "lucide-react";

import { PageHeader } from "@/components/dashboard/page-header";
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
import type { OrtuPageContext } from "@/lib/page-context";

type BlockedState = Exclude<OrtuPageContext, { state: "ok" }>["state"];

export function OrtuAccessState({
  state,
  eyebrow,
  deniedHref = "/dashboard/ortu",
}: {
  state: BlockedState;
  eyebrow: string;
  deniedHref?: string;
}) {
  if (state === "no-profile") {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow={eyebrow}
          title="Profil orang tua tidak ditemukan."
          description="Akun ini memiliki role ORTU, tetapi belum memiliki profil Parent."
        />
        <Alert variant="error">
          Hubungi Admin untuk melengkapi profil dan tautan anak.
        </Alert>
      </div>
    );
  }

  if (state === "no-children") {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow={eyebrow}
          title="Belum ada anak tertaut."
          description="Akses hanya diberikan setelah Admin menautkan akun ini ke mahasiswa."
        />
        <Alert variant="info">
          Hubungi Admin untuk melakukan penautan. Penautan tidak dapat dilakukan
          sendiri dari akun orang tua.
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={eyebrow}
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
        <CardContent className="flex flex-wrap gap-2">
          <Link
            href={deniedHref}
            className={buttonStyles({ variant: "primary" })}
          >
            <LockKeyhole className="h-4 w-4" aria-hidden="true" />
            Kembali ke anak yang tertaut
          </Link>
          <span className="flex items-center gap-1.5 text-[11px] text-ink/50">
            <UserRoundX className="h-3.5 w-3.5" aria-hidden="true" />
            Anti-IDOR · ParentStudent
          </span>
        </CardContent>
      </Card>
    </div>
  );
}
