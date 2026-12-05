import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, History } from "lucide-react";

import { ActivityLogView } from "@/components/admin/activity-log-view";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/lib/auth/session";
import { getAuditLogs, getAuditOverview } from "@/lib/data/admin";
import { auditQuerySchema } from "@/lib/validation/audit";

export const metadata: Metadata = {
  title: "Aktivitas Terbaru",
};

export const instant = false;

function firstValue(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<{
    action?: string | string[];
    q?: string | string[];
  }>;
}) {
  await requireRole("ADMIN");

  const params = await searchParams;
  const parsed = auditQuerySchema.safeParse({
    action: firstValue(params.action),
    q: firstValue(params.q),
  });
  const filters = parsed.success ? parsed.data : {};

  const [logs, overview] = await Promise.all([
    getAuditLogs({ action: filters.action, q: filters.q, limit: 100 }),
    getAuditOverview(),
  ]);

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Admin · Aktivitas"
        title="Jejak aktivitas sistem."
        description="Catatan login, perubahan pengguna, penautan anak, mutasi nilai dan perilaku, serta perubahan tagihan, pembayaran, dan event akademik. Log tidak dapat diubah dari UI dan tidak menyimpan password, NIK, atau token."
        action={
          <Badge variant="dark">
            <History className="h-3.5 w-3.5" aria-hidden="true" />
            Aktivitas aktif
          </Badge>
        }
      />

      <p className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-ink/50">
        Halaman ini tetap tersedia untuk kompatibilitas. Gunakan halaman
        Aktivitas Terbaru untuk navigasi utama.
        <Link
          href="/dashboard/admin/aktivitas"
          className="inline-flex items-center gap-1 font-bold text-ink underline decoration-2 underline-offset-2"
        >
          Buka Aktivitas Terbaru
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </p>

      <ActivityLogView
        logs={logs}
        overview={overview}
        filters={filters}
        basePath="/dashboard/admin/audit"
      />
    </div>
  );
}
