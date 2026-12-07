import { CreditCard, ReceiptText } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, Td, Th } from "@/components/ui/table";
import type { StudentInvoiceRow } from "@/lib/dto";
import { INVOICE_STATUS_LABELS } from "@/lib/finance";
import { formatCurrency, formatDate } from "@/lib/format";

const STATUS_BADGES = {
  UNPAID: "danger",
  PARTIAL: "outline",
  PAID: "lime",
} as const;

export function FinanceInvoices({ invoices }: { invoices: StudentInvoiceRow[] }) {
  if (invoices.length === 0) {
    return (
      <Card className="p-5">
        <p className="text-sm font-bold">Belum ada tagihan.</p>
        <p className="mt-1 text-xs leading-5 text-ink/55">
          Tagihan UKT dan pembayaran akan tampil di sini.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {invoices.map((invoice) => {
        const remaining = Math.max(0, invoice.jumlah - invoice.jumlahDibayar);

        return (
          <Card key={invoice.id}>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[10px] font-bold tracking-wide text-ink/45">
                    {invoice.jenis} · {invoice.periode}
                  </p>
                  <CardTitle className="mt-0.5 text-lg">
                    {formatCurrency(invoice.jumlah)}
                  </CardTitle>
                  <p className="mt-1 text-[11px] text-ink/50">
                    Jatuh tempo {formatDate(invoice.jatuhTempo)} · dibayar{" "}
                    {formatCurrency(invoice.jumlahDibayar)}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <Badge variant={STATUS_BADGES[invoice.status]}>
                    {INVOICE_STATUS_LABELS[invoice.status]}
                  </Badge>
                  <span className="text-xs font-bold">
                    Sisa {formatCurrency(remaining)}
                  </span>
                </div>
              </div>
            </CardHeader>

            <CardContent className="pt-0">
              {invoice.catatan ? (
                <p className="mb-3 rounded-lg border-2 border-dashed border-ink/20 bg-cream p-2.5 text-[11px] leading-5 text-ink/60">
                  {invoice.catatan}
                </p>
              ) : null}

              <div className="flex items-center gap-2 text-[11px] font-bold tracking-wide text-ink/45 uppercase">
                <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                Riwayat pembayaran
              </div>

              {invoice.payments.length === 0 ? (
                <p className="mt-2 flex items-center gap-1.5 text-xs text-ink/55">
                  <ReceiptText className="h-3.5 w-3.5" aria-hidden="true" />
                  Belum ada pembayaran tercatat.
                </p>
              ) : (
                <div className="mt-2">
                  <Table aria-label={`Pembayaran ${invoice.jenis} ${invoice.periode}`}>
                    <thead>
                      <tr>
                        <Th>Tanggal</Th>
                        <Th>Metode</Th>
                        <Th>Referensi</Th>
                        <Th>Jumlah</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {invoice.payments.map((payment) => (
                        <tr key={payment.id}>
                          <Td className="text-xs">
                            {formatDate(payment.tanggalBayar)}
                          </Td>
                          <Td className="text-xs">{payment.metode}</Td>
                          <Td className="font-mono text-[11px]">
                            {payment.referensi ?? "—"}
                          </Td>
                          <Td className="text-sm font-bold">
                            {formatCurrency(payment.jumlah)}
                          </Td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
