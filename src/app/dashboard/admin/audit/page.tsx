import type { Metadata } from "next";
import Link from "next/link";
import {
  Activity,
  Filter,
  History,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";

import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Table, TableEmpty, Td, Th } from "@/components/ui/table";
import { requireRole } from "@/lib/auth/session";
import { ROLE_LABELS } from "@/lib/auth/roles";
import {
  AUDIT_ACTIONS,
  AUDIT_ACTION_LABELS,
  auditActionBadge,
} from "@/lib/audit/actions";
import { getAuditLogs, getAuditOverview } from "@/lib/data/admin";
import { formatDateTime } from "@/lib/format";
import { auditQuerySchema } from "@/lib/validation/audit";

export const metadata: Metadata = {
  title: "Audit Log",
};

export const instant = false;

function firstValue(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function shortId(value: string | null): string {
  if (!value) return "—";
  return value.length > 20
    ? `${value.slice(0, 10)}…${value.slice(-5)}`
    : value;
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
        eyebrow="Admin · Keamanan"
        title="Jejak aktivitas sistem."
        description="Catatan login, perubahan pengguna, penautan anak, serta mutasi nilai dan perilaku. Log tidak dapat diubah dari UI dan tidak menyimpan password, NIK, atau token."
        action={
          <Badge variant="dark">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Audit aktif
          </Badge>
        }
      />

      <section
        aria-label="Ringkasan audit"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label="Total peristiwa"
          value={overview.totalEvents}
          icon={History}
          accent="purple"
          hint="Seluruh log tersimpan"
        />
        <StatCard
          label="Login gagal"
          value={overview.failedLogins24h}
          icon={ShieldAlert}
          accent="orange"
          hint="24 jam terakhir"
        />
        <StatCard
          label="Mutasi data"
          value={overview.mutations24h}
          icon={Activity}
          accent="lime"
          hint="24 jam terakhir"
        />
        <StatCard
          label="Sesi aktif"
          value={overview.activeSessions}
          icon={Users}
          accent="white"
          hint="Belum dicabut / kedaluwarsa"
        />
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Filter audit</CardTitle>
          <CardDescription>
            Cari berdasarkan email aktor atau ID entitas. IP ditampilkan sebagai
            hash agar alamat mentah tidak tersimpan.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            method="get"
            className="flex flex-col gap-3 lg:flex-row lg:items-end"
          >
            <div className="min-w-0 flex-1">
              <label
                htmlFor="audit-q"
                className="mb-2 block text-sm font-bold text-ink"
              >
                Pencarian
              </label>
              <Input
                id="audit-q"
                name="q"
                type="search"
                defaultValue={filters.q ?? ""}
                placeholder="email aktor atau ID entitas"
              />
            </div>
            <div className="w-full lg:w-64">
              <label
                htmlFor="audit-action"
                className="mb-2 block text-sm font-bold text-ink"
              >
                Aksi
              </label>
              <Select
                id="audit-action"
                name="action"
                defaultValue={filters.action ?? ""}
              >
                <option value="">Semua aksi</option>
                {AUDIT_ACTIONS.map((action) => (
                  <option key={action} value={action}>
                    {AUDIT_ACTION_LABELS[action]}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex gap-2">
              <Button type="submit" variant="primary" size="md">
                <Search className="h-4 w-4" aria-hidden="true" />
                Terapkan
              </Button>
              <Link
                href="/dashboard/admin/audit"
                className={buttonStyles({ variant: "outline", size: "md" })}
              >
                <Filter className="h-4 w-4" aria-hidden="true" />
                Reset
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>100 peristiwa terbaru</CardTitle>
          <CardDescription>
            Aktor ditampilkan dari snapshot log, sehingga tetap terbaca setelah
            akun dihapus. Metadata hanya memuat ringkasan perubahan.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table aria-label="Audit log SIAKAD">
            <thead>
              <tr>
                <Th>Waktu</Th>
                <Th>Aktor</Th>
                <Th>Aksi</Th>
                <Th>Entitas</Th>
                <Th>Detail</Th>
                <Th>IP hash</Th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <TableEmpty colSpan={6}>
                  Belum ada log yang cocok dengan filter ini.
                </TableEmpty>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-cream/60">
                    <Td className="whitespace-nowrap text-xs">
                      {formatDateTime(log.createdAt)}
                    </Td>
                    <Td>
                      <p className="max-w-52 truncate text-xs font-bold">
                        {log.actorEmail ?? "Tidak dikenal"}
                      </p>
                      <p className="mt-1">
                        {log.actorRole ? (
                          <Badge variant="outline">
                            {ROLE_LABELS[log.actorRole]}
                          </Badge>
                        ) : (
                          <span className="text-[11px] text-ink/40">
                            Tanpa sesi
                          </span>
                        )}
                      </p>
                    </Td>
                    <Td>
                      <Badge variant={auditActionBadge(log.action)}>
                        {log.actionLabel}
                      </Badge>
                    </Td>
                    <Td>
                      <p className="font-mono text-[11px] uppercase">
                        {log.entityType}
                      </p>
                      <p className="max-w-44 truncate font-mono text-[10px] text-ink/45">
                        {shortId(log.entityId)}
                      </p>
                    </Td>
                    <Td>
                      <p className="max-w-72 text-xs leading-5 text-ink/60">
                        {log.metadataText ?? "—"}
                      </p>
                    </Td>
                    <Td className="font-mono text-[11px] text-ink/45">
                      {log.ipHash ?? "—"}
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
