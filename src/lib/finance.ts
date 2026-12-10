import type { InvoiceStatusValue } from "@/lib/dto";

export function invoiceStatusFor(
  jumlah: number,
  jumlahDibayar: number,
): InvoiceStatusValue {
  if (jumlahDibayar <= 0) {
    return "UNPAID";
  }
  if (jumlahDibayar >= jumlah) {
    return "PAID";
  }
  return "PARTIAL";
}

export const INVOICE_STATUS_LABELS: Record<InvoiceStatusValue, string> = {
  UNPAID: "Belum lunas",
  PARTIAL: "Sebagian",
  PAID: "Lunas",
};

export const SCHOLARSHIP_WAIVER_NOTE =
  "Dibebaskan otomatis karena mahasiswa penerima beasiswa.";

export const PAYMENT_METHOD_LABELS = {
  CASH: "Tunai",
  TRANSFER: "Transfer",
  VIRTUAL_ACCOUNT: "Virtual account",
  OTHER: "Lainnya",
} as const;
