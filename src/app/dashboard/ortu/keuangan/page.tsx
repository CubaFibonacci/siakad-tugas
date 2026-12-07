import type { Metadata } from "next";
import { CreditCard, ReceiptText, Wallet } from "lucide-react";

import { FinanceInvoices } from "@/components/academic/finance-invoices";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { OrtuAccessState } from "@/components/ortu/ortu-access-state";
import { OrtuChildNav } from "@/components/ortu/ortu-child-nav";
import { Badge } from "@/components/ui/badge";
import { getInvoicesForStudent } from "@/lib/data/learning";
import { formatCurrency } from "@/lib/format";
import { getOrtuPageContext } from "@/lib/page-context";

export const metadata: Metadata = {
  title: "Keuangan Anak",
};

export const instant = false;

export default async function OrtuFinancePage({
  searchParams,
}: {
  searchParams: Promise<{ anak?: string | string[] }>;
}) {
  const context = await getOrtuPageContext(searchParams);

  if (context.state !== "ok") {
    return (
      <OrtuAccessState state={context.state} eyebrow="Orang tua · Keuangan" />
    );
  }

  const { selected, children } = context;
  const invoices = await getInvoicesForStudent(selected.id);
  const total = invoices.reduce((sum, invoice) => sum + invoice.jumlah, 0);
  const paid = invoices.reduce(
    (sum, invoice) => sum + invoice.jumlahDibayar,
    0,
  );
  const remaining = Math.max(0, total - paid);
  const unpaidCount = invoices.filter(
    (invoice) => invoice.status !== "PAID",
  ).length;

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Orang tua · Keuangan"
        title={`Keuangan ${selected.nama}.`}
        description="Tagihan dan pembayaran yang tercatat. Data hanya dapat dilihat untuk anak yang tertaut."
        action={
          <Badge variant={unpaidCount > 0 ? "danger" : "lime"}>
            <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
            {unpaidCount} tagihan belum lunas
          </Badge>
        }
      />

      <OrtuChildNav
        students={children}
        activeId={selected.id}
        basePath="/dashboard/ortu/keuangan"
      />

      <section
        aria-label="Ringkasan keuangan anak"
        className="grid gap-4 sm:grid-cols-3"
      >
        <StatCard
          label="Total tagihan"
          value={formatCurrency(total)}
          icon={ReceiptText}
          accent="purple"
          hint={`${invoices.length} tagihan`}
        />
        <StatCard
          label="Sudah dibayar"
          value={formatCurrency(paid)}
          icon={CreditCard}
          accent="lime"
          hint="Akumulasi pembayaran"
        />
        <StatCard
          label="Sisa tagihan"
          value={formatCurrency(remaining)}
          icon={Wallet}
          accent={remaining > 0 ? "orange" : "cream"}
          hint={`${unpaidCount} tagihan belum lunas`}
        />
      </section>

      <FinanceInvoices invoices={invoices} />
    </div>
  );
}
