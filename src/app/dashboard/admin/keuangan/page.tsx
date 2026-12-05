import type { Metadata } from "next";
import { Wallet } from "lucide-react";

import { AdminFinanceManager } from "@/components/admin/admin-finance-manager";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/lib/auth/session";
import { getFinanceInvoices, getStudentOptions } from "@/lib/data/admin";

export const metadata: Metadata = {
  title: "Keuangan Admin",
};

export const instant = false;

export default async function AdminFinancePage() {
  await requireRole("ADMIN");
  const [invoices, students] = await Promise.all([
    getFinanceInvoices(),
    getStudentOptions(),
  ]);

  const unpaidCount = invoices.filter(
    (invoice) => invoice.status !== "PAID",
  ).length;

  return (
    <div>
      <PageHeader
        eyebrow="Admin · Keuangan"
        title="Kelola tagihan & pembayaran."
        description="Catat tagihan akademik per mahasiswa dan pembayaran cicilan. Status lunas dihitung otomatis dari akumulasi pembayaran yang tercatat."
        action={
          <Badge variant="lime">
            <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
            {unpaidCount} belum lunas
          </Badge>
        }
      />
      <AdminFinanceManager invoices={invoices} students={students} />
    </div>
  );
}
