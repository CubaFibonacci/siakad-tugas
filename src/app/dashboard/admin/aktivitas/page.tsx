import type { Metadata } from "next";
import { History } from "lucide-react";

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

export default async function AdminActivityPage({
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
        description="Pantau login, perubahan pengguna, penautan anak, mutasi nilai dan perilaku, serta perubahan tagihan, pembayaran, dan event akademik dalam satu tempat."
        action={
          <Badge variant="dark">
            <History className="h-3.5 w-3.5" aria-hidden="true" />
            Aktivitas aktif
          </Badge>
        }
      />

      <ActivityLogView
        logs={logs}
        overview={overview}
        filters={filters}
        basePath="/dashboard/admin/aktivitas"
      />
    </div>
  );
}
