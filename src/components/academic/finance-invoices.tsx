"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CreditCard,
  Loader2,
  ReceiptText,
  Wallet,
  X,
} from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Table, Td, Th } from "@/components/ui/table";
import { apiFetch } from "@/lib/client/api";
import type { StudentInvoiceRow } from "@/lib/dto";
import { INVOICE_STATUS_LABELS, PAYMENT_METHOD_LABELS } from "@/lib/finance";
import { formatCurrency, formatDate } from "@/lib/format";

const STATUS_BADGES = {
  UNPAID: "danger",
  PARTIAL: "outline",
  PAID: "lime",
} as const;

type PaymentMethod = "VIRTUAL_ACCOUNT" | "TRANSFER" | "OTHER";

export function FinanceInvoices({
  invoices,
  canPay = false,
  fundedByScholarship = false,
}: {
  invoices: StudentInvoiceRow[];
  canPay?: boolean;
  fundedByScholarship?: boolean;
}) {
  const router = useRouter();
  const [payingId, setPayingId] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("VIRTUAL_ACCOUNT");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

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

  function startPayment(invoice: StudentInvoiceRow) {
    const remaining = Math.max(0, invoice.jumlah - invoice.jumlahDibayar);
    setPayingId(invoice.id);
    setAmount(String(remaining));
    setMethod("VIRTUAL_ACCOUNT");
    setError(null);
    setSuccess(null);
  }

  function cancelPayment() {
    setPayingId(null);
    setAmount("");
    setError(null);
  }

  async function submitPayment(invoice: StudentInvoiceRow) {
    const remaining = Math.max(0, invoice.jumlah - invoice.jumlahDibayar);
    const jumlah = Number(amount);
    setError(null);
    setSuccess(null);

    if (!Number.isInteger(jumlah) || jumlah <= 0) {
      setError("Jumlah pembayaran harus bilangan bulat lebih dari 0.");
      return;
    }

    if (jumlah > remaining) {
      setError(
        `Pembayaran melebihi sisa tagihan (${formatCurrency(remaining)}).`,
      );
      return;
    }

    setIsSubmitting(true);

    const result = await apiFetch<{
      id: string;
      status: string;
      jumlahDibayar: number;
      referensi: string;
    }>(`/api/mahasiswa/invoices/${invoice.id}/payments`, {
      method: "POST",
      body: JSON.stringify({ jumlah, metode: method }),
    });

    setIsSubmitting(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setPayingId(null);
    setSuccess(
      `Pembayaran ${formatCurrency(jumlah)} berhasil disimulasikan. Referensi: ${result.data.referensi}.`,
    );
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {error ? <Alert variant="error">{error}</Alert> : null}
      {success ? <Alert variant="success">{success}</Alert> : null}

      {invoices.map((invoice) => {
        const remaining = Math.max(0, invoice.jumlah - invoice.jumlahDibayar);
        const isPaying = payingId === invoice.id;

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
                    Jatuh tempo {formatDate(invoice.jatuhTempo)} ·{" "}
                    {fundedByScholarship
                      ? "dibebaskan melalui beasiswa"
                      : `dibayar ${formatCurrency(invoice.jumlahDibayar)}`}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <Badge variant={STATUS_BADGES[invoice.status]}>
                    {INVOICE_STATUS_LABELS[invoice.status]}
                  </Badge>
                  <span className="text-xs font-bold">
                    Sisa {formatCurrency(remaining)}
                  </span>
                  {canPay && !fundedByScholarship && remaining > 0 ? (
                    <button
                      type="button"
                      onClick={() => startPayment(invoice)}
                      disabled={isPaying}
                      className={buttonStyles({
                        variant: "primary",
                        size: "sm",
                        className: "h-8 rounded-lg px-3",
                      })}
                    >
                      <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                      Bayar UKT
                    </button>
                  ) : null}
                </div>
              </div>
            </CardHeader>

            <CardContent className="pt-0">
              {invoice.catatan ? (
                <p className="mb-3 rounded-lg border-2 border-dashed border-ink/20 bg-cream p-2.5 text-[11px] leading-5 text-ink/60">
                  {invoice.catatan}
                </p>
              ) : null}

              {canPay && isPaying ? (
                <div className="mb-4 rounded-xl border-2 border-ink bg-lime/20 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide">
                        Simulasi pembayaran UKT
                      </p>
                      <p className="mt-1 text-[11px] leading-5 text-ink/60">
                        Tidak ada transaksi uang nyata. Referensi virtual
                        account/transfer dibuat otomatis oleh server.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={cancelPayment}
                      aria-label="Tutup formulir pembayaran"
                      className={buttonStyles({
                        variant: "outline",
                        size: "icon",
                        className: "h-7 w-7 rounded-lg",
                      })}
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div>
                      <Label htmlFor={`pay-amount-${invoice.id}`}>
                        Jumlah (Rp)
                      </Label>
                      <Input
                        id={`pay-amount-${invoice.id}`}
                        type="number"
                        min={1}
                        max={remaining}
                        step={1}
                        value={amount}
                        onChange={(event) => setAmount(event.target.value)}
                      />
                    </div>
                    <div>
                      <Label htmlFor={`pay-method-${invoice.id}`}>
                        Metode
                      </Label>
                      <Select
                        id={`pay-method-${invoice.id}`}
                        value={method}
                        onChange={(event) =>
                          setMethod(event.target.value as PaymentMethod)
                        }
                      >
                        <option value="VIRTUAL_ACCOUNT">
                          {PAYMENT_METHOD_LABELS.VIRTUAL_ACCOUNT}
                        </option>
                        <option value="TRANSFER">
                          {PAYMENT_METHOD_LABELS.TRANSFER}
                        </option>
                        <option value="OTHER">
                          {PAYMENT_METHOD_LABELS.OTHER}
                        </option>
                      </Select>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => submitPayment(invoice)}
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? (
                        <Loader2
                          className="h-4 w-4 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <CreditCard
                          className="h-4 w-4"
                          aria-hidden="true"
                        />
                      )}
                      Proses pembayaran
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={cancelPayment}
                      disabled={isSubmitting}
                    >
                      Batal
                    </Button>
                  </div>
                </div>
              ) : null}

              <div className="flex items-center gap-2 text-[11px] font-bold tracking-wide text-ink/45 uppercase">
                <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                Riwayat pembayaran
              </div>

              {invoice.payments.length === 0 ? (
                <p className="mt-2 flex items-center gap-1.5 text-xs text-ink/55">
                  <ReceiptText className="h-3.5 w-3.5" aria-hidden="true" />
                  {fundedByScholarship
                    ? "Tidak ada pembayaran tunai; tagihan dibebaskan melalui beasiswa."
                    : "Belum ada pembayaran tercatat."}
                </p>
              ) : (
                <div className="mt-2">
                  <Table
                    aria-label={`Pembayaran ${invoice.jenis} ${invoice.periode}`}
                  >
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
                          <Td className="text-xs">
                            {PAYMENT_METHOD_LABELS[payment.metode]}
                          </Td>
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
