import type { Metadata } from "next";
import { CreditCard, ReceiptText, Wallet } from "lucide-react";

import { FinanceInvoices } from "@/components/academic/finance-invoices";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { StudentProfileMissing } from "@/components/mahasiswa/student-profile-missing";
import { Badge } from "@/components/ui/badge";
import { getInvoicesForStudent } from "@/lib/data/learning";
import { formatCurrency } from "@/lib/format";
import { getStudentPageContext } from "@/lib/page-context";

export const metadata: Metadata = {
  title: "Keuangan",
};

export const instant = false;

export default async function MahasiswaFinancePage({
  searchParams,
}: {
  searchParams: Promise<{ semester?: string | string[] }>;
}) {
  const context = await getStudentPageContext(searchParams);

  if (context.state !== "ok") {
    return <StudentProfileMissing eyebrow="Mahasiswa · Keuangan" />;
  }

  const { student } = context;
  const invoices = await getInvoicesForStudent(student.id);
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
        eyebrow="Mahasiswa · Keuangan"
        title="Tagihan & pembayaran."
        description="Tagihan UKT dan riwayat pembayaran yang tercatat untuk akun Anda. Status lunas dihitung dari akumulasi pembayaran."
        action={
          <Badge variant={unpaidCount > 0 ? "danger" : "lime"}>
            <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
            {unpaidCount} tagihan belum lunas
          </Badge>
        }
      />

      <section
        aria-label="Ringkasan keuangan"
        className="grid gap-4 sm:grid-cols-3"
      >
        <StatCard
          label="Total tagihan"
          value={formatCurrency(total)}
          icon={ReceiptText}
          accent="purple"
          hint={`${invoices.length} tagihan tercatat`}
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

      <FinanceInvoices invoices={invoices} canPay />
    </div>
  );
}
