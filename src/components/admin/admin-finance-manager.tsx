"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  CreditCard,
  Loader2,
  Pencil,
  Plus,
  ReceiptText,
  Search,
  Trash2,
  Wallet,
  X,
} from "lucide-react";

import { StatCard } from "@/components/dashboard/stat-card";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Table, TableEmpty, Td, Th } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch } from "@/lib/client/api";
import type {
  FinanceInvoiceRow,
  InvoiceStatusValue,
  PaymentMethodValue,
  StudentOption,
} from "@/lib/dto";
import {
  INVOICE_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
} from "@/lib/finance";
import { formatCurrency, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

const STATUS_BADGE: Record<
  InvoiceStatusValue,
  "danger" | "purple" | "lime"
> = {
  UNPAID: "danger",
  PARTIAL: "purple",
  PAID: "lime",
};

type InvoiceFormState = {
  studentId: string;
  jenis: string;
  periode: string;
  jumlah: string;
  jatuhTempo: string;
  catatan: string;
};

type PaymentFormState = {
  jumlah: string;
  metode: PaymentMethodValue;
  referensi: string;
  tanggalBayar: string;
};

function jakartaDateInput(value: string | Date = new Date()): string {
  const date = typeof value === "string" ? new Date(value) : value;

  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function fromJakartaDate(value: string): string {
  return `${value}T00:00:00+07:00`;
}

function emptyInvoiceForm(students: StudentOption[]): InvoiceFormState {
  return {
    studentId: students[0]?.id ?? "",
    jenis: "",
    periode: "",
    jumlah: "",
    jatuhTempo: jakartaDateInput(),
    catatan: "",
  };
}

function formFromInvoice(invoice: FinanceInvoiceRow): InvoiceFormState {
  return {
    studentId: invoice.studentId,
    jenis: invoice.jenis,
    periode: invoice.periode,
    jumlah: String(invoice.jumlah),
    jatuhTempo: jakartaDateInput(invoice.jatuhTempo),
    catatan: invoice.catatan ?? "",
  };
}

function emptyPaymentForm(remaining: number): PaymentFormState {
  return {
    jumlah: String(Math.max(remaining, 0)),
    metode: "TRANSFER",
    referensi: "",
    tanggalBayar: jakartaDateInput(),
  };
}

export function AdminFinanceManager({
  invoices,
  students,
}: {
  invoices: FinanceInvoiceRow[];
  students: StudentOption[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | InvoiceStatusValue>(
    "ALL",
  );
  const [form, setForm] = useState<InvoiceFormState>(() =>
    emptyInvoiceForm(students),
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [payment, setPayment] = useState<PaymentFormState>(() =>
    emptyPaymentForm(0),
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPaying, setIsPaying] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const editing = editingId
    ? (invoices.find((invoice) => invoice.id === editingId) ?? null)
    : null;
  const paying = payingId
    ? (invoices.find((invoice) => invoice.id === payingId) ?? null)
    : null;

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();

    return invoices.filter((invoice) => {
      if (statusFilter !== "ALL" && invoice.status !== statusFilter) {
        return false;
      }
      if (!needle) {
        return true;
      }

      return [
        invoice.studentNama,
        invoice.studentNim,
        invoice.jenis,
        invoice.periode,
        invoice.catatan,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [invoices, query, statusFilter]);

  const totalTagihan = invoices.reduce(
    (total, invoice) => total + invoice.jumlah,
    0,
  );
  const totalDibayar = invoices.reduce(
    (total, invoice) => total + invoice.jumlahDibayar,
    0,
  );
  const totalSisa = totalTagihan - totalDibayar;
  const unpaidCount = invoices.filter(
    (invoice) => invoice.status !== "PAID",
  ).length;

  function updateForm<K extends keyof InvoiceFormState>(
    key: K,
    value: InvoiceFormState[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function updatePayment<K extends keyof PaymentFormState>(
    key: K,
    value: PaymentFormState[K],
  ) {
    setPayment((current) => ({ ...current, [key]: value }));
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyInvoiceForm(students));
    setError(null);
  }

  function startEdit(invoice: FinanceInvoiceRow) {
    setEditingId(invoice.id);
    setForm(formFromInvoice(invoice));
    setPayingId(null);
    setError(null);
    setSuccess(null);

    window.requestAnimationFrame(() => {
      document
        .getElementById("form-tagihan")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
      (document.getElementById("invoice-jenis") as HTMLInputElement | null)?.focus(
        { preventScroll: true },
      );
    });
  }

  function openPayment(invoice: FinanceInvoiceRow) {
    const remaining = invoice.jumlah - invoice.jumlahDibayar;

    setPayingId(invoice.id);
    setPayment(emptyPaymentForm(remaining));
    setEditingId(null);
    setError(null);
    setSuccess(null);
  }

  function closePayment() {
    setPayingId(null);
    setError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!form.studentId) {
      setError("Pilih mahasiswa terlebih dahulu.");
      return;
    }
    if (!form.jenis.trim()) {
      setError("Jenis tagihan wajib diisi.");
      return;
    }
    if (!form.periode.trim()) {
      setError("Periode wajib diisi.");
      return;
    }

    const jumlah = Number(form.jumlah);
    if (!Number.isInteger(jumlah) || jumlah < 1) {
      setError("Jumlah tagihan harus bilangan bulat minimal Rp1.");
      return;
    }
    if (!form.jatuhTempo) {
      setError("Jatuh tempo wajib diisi.");
      return;
    }

    setIsSubmitting(true);

    const payload = {
      jenis: form.jenis.trim(),
      periode: form.periode.trim(),
      jumlah,
      jatuhTempo: fromJakartaDate(form.jatuhTempo),
      catatan: form.catatan.trim() || null,
    };

    const result = await apiFetch<{ id: string }>(
      editingId
        ? `/api/admin/finance/invoices/${editingId}`
        : "/api/admin/finance/invoices",
      {
        method: editingId ? "PATCH" : "POST",
        body: JSON.stringify(
          editingId ? payload : { ...payload, studentId: form.studentId },
        ),
      },
    );

    setIsSubmitting(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setSuccess(editingId ? "Tagihan diperbarui." : "Tagihan baru dibuat.");
    setEditingId(null);
    setForm(emptyInvoiceForm(students));
    router.refresh();
  }

  async function handlePayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!paying) {
      setError("Pilih tagihan yang akan dibayar.");
      return;
    }

    const jumlah = Number(payment.jumlah);
    const remaining = paying.jumlah - paying.jumlahDibayar;

    if (!Number.isInteger(jumlah) || jumlah < 1) {
      setError("Jumlah pembayaran harus bilangan bulat minimal Rp1.");
      return;
    }
    if (jumlah > remaining) {
      setError(
        `Pembayaran melebihi sisa tagihan (${formatCurrency(remaining)}).`,
      );
      return;
    }
    if (!payment.tanggalBayar) {
      setError("Tanggal bayar wajib diisi.");
      return;
    }

    setIsPaying(true);

    const result = await apiFetch<{ id: string }>(
      `/api/admin/finance/invoices/${paying.id}/payments`,
      {
        method: "POST",
        body: JSON.stringify({
          jumlah,
          metode: payment.metode,
          referensi: payment.referensi.trim() || null,
          tanggalBayar: fromJakartaDate(payment.tanggalBayar),
        }),
      },
    );

    setIsPaying(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setSuccess(
      `Pembayaran ${formatCurrency(jumlah)} untuk ${paying.studentNama} dicatat.`,
    );
    setPayingId(null);
    router.refresh();
  }

  async function removeInvoice(invoice: FinanceInvoiceRow) {
    if (
      !window.confirm(
        `Hapus tagihan ${invoice.jenis} ${invoice.periode} milik ${invoice.studentNama}? Pembayaran terkait juga akan dihapus.`,
      )
    ) {
      return;
    }

    setError(null);
    setSuccess(null);
    setBusyId(invoice.id);

    const result = await apiFetch<{ id: string; deleted: boolean }>(
      `/api/admin/finance/invoices/${invoice.id}`,
      { method: "DELETE" },
    );

    setBusyId(null);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    if (editingId === invoice.id) {
      setEditingId(null);
      setForm(emptyInvoiceForm(students));
    }
    if (payingId === invoice.id) {
      setPayingId(null);
    }

    setSuccess(`Tagihan ${invoice.jenis} dihapus.`);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      {error ? <Alert variant="error">{error}</Alert> : null}
      {success ? <Alert variant="success">{success}</Alert> : null}

      <section
        aria-label="Ringkasan keuangan"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label="Total tagihan"
          value={formatCurrency(totalTagihan)}
          icon={ReceiptText}
          accent="purple"
          hint={`${invoices.length} tagihan tercatat`}
        />
        <StatCard
          label="Sudah dibayar"
          value={formatCurrency(totalDibayar)}
          icon={Wallet}
          accent="lime"
          hint="Akumulasi pembayaran"
        />
        <StatCard
          label="Sisa tagihan"
          value={formatCurrency(totalSisa)}
          icon={CreditCard}
          accent="orange"
          hint="Belum dibayar"
        />
        <StatCard
          label="Belum lunas"
          value={unpaidCount}
          icon={ReceiptText}
          accent="white"
          hint="Tagihan aktif"
        />
      </section>

      <div className="grid gap-5 xl:grid-cols-[0.85fr_1.15fr]">
        <Card id="form-tagihan" className="h-fit scroll-mt-24">
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle>
                    {editing ? "Edit tagihan" : "Tambah tagihan"}
                  </CardTitle>
                  {editing ? <Badge variant="purple">Mode edit</Badge> : null}
                </div>
                <CardDescription>
                  Tagihan dapat diedit selama jumlahnya tidak lebih kecil dari
                  pembayaran yang sudah tercatat.
                </CardDescription>
              </div>
              {editing ? (
                <button
                  type="button"
                  onClick={resetForm}
                  aria-label="Batal edit"
                  className={buttonStyles({
                    variant: "outline",
                    size: "icon",
                    className: "h-8 w-8 shrink-0 rounded-lg",
                  })}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="invoice-student">Mahasiswa</Label>
                <Select
                  id="invoice-student"
                  value={form.studentId}
                  onChange={(event) =>
                    updateForm("studentId", event.target.value)
                  }
                  disabled={Boolean(editing)}
                  required
                >
                  <option value="">Pilih mahasiswa</option>
                  {students.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.nama} — {student.nim}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="invoice-jenis">Jenis tagihan</Label>
                  <Input
                    id="invoice-jenis"
                    value={form.jenis}
                    onChange={(event) =>
                      updateForm("jenis", event.target.value)
                    }
                    placeholder="Contoh: UKT"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="invoice-periode">Periode</Label>
                  <Input
                    id="invoice-periode"
                    value={form.periode}
                    onChange={(event) =>
                      updateForm("periode", event.target.value)
                    }
                    placeholder="Contoh: Ganjil 2026/2027"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="invoice-jumlah">Jumlah (Rp)</Label>
                  <Input
                    id="invoice-jumlah"
                    type="number"
                    min={1}
                    step={1}
                    value={form.jumlah}
                    onChange={(event) =>
                      updateForm("jumlah", event.target.value)
                    }
                    placeholder="4500000"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="invoice-due">Jatuh tempo</Label>
                  <Input
                    id="invoice-due"
                    type="date"
                    value={form.jatuhTempo}
                    onChange={(event) =>
                      updateForm("jatuhTempo", event.target.value)
                    }
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="invoice-notes">Catatan (opsional)</Label>
                <Textarea
                  id="invoice-notes"
                  value={form.catatan}
                  onChange={(event) =>
                    updateForm("catatan", event.target.value)
                  }
                  placeholder="Informasi tambahan untuk tagihan ini…"
                  maxLength={500}
                  className="min-h-20"
                />
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : editing ? (
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  )}
                  {editing ? "Simpan perubahan" : "Buat tagihan"}
                </Button>
                {editing ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={resetForm}
                    disabled={isSubmitting}
                  >
                    Batal
                  </Button>
                ) : null}
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle>Daftar tagihan</CardTitle>
                <CardDescription>
                  {invoices.length} tagihan · {unpaidCount} belum lunas.
                </CardDescription>
              </div>
              <Badge variant="dark">Keuangan</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_170px]">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40"
                  aria-hidden="true"
                />
                <Input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Cari mahasiswa, NIM, jenis, periode…"
                  className="pl-9"
                  aria-label="Cari tagihan"
                />
              </div>
              <Select
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(
                    event.target.value as "ALL" | InvoiceStatusValue,
                  )
                }
                aria-label="Filter status tagihan"
              >
                <option value="ALL">Semua status</option>
                {(
                  Object.keys(INVOICE_STATUS_LABELS) as InvoiceStatusValue[]
                ).map((status) => (
                  <option key={status} value={status}>
                    {INVOICE_STATUS_LABELS[status]}
                  </option>
                ))}
              </Select>
            </div>

            <Table aria-label="Daftar tagihan mahasiswa">
              <thead>
                <tr>
                  <Th>Mahasiswa</Th>
                  <Th>Tagihan</Th>
                  <Th>Jumlah</Th>
                  <Th>Dibayar</Th>
                  <Th>Sisa</Th>
                  <Th>Jatuh tempo</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Aksi</Th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <TableEmpty colSpan={8}>
                    Tidak ada tagihan yang cocok dengan filter.
                  </TableEmpty>
                ) : (
                  filtered.map((invoice) => {
                    const remaining = invoice.jumlah - invoice.jumlahDibayar;
                    const isEditing = editingId === invoice.id;

                    return (
                      <tr
                        key={invoice.id}
                        className={cn(
                          "hover:bg-cream/60",
                          isEditing && "bg-brand/15",
                        )}
                      >
                        <Td>
                          <p className="text-sm font-bold">
                            {invoice.studentNama}
                          </p>
                          <p className="font-mono text-[11px] text-ink/45">
                            {invoice.studentNim}
                          </p>
                        </Td>
                        <Td>
                          <p className="text-xs font-bold">{invoice.jenis}</p>
                          <p className="text-[11px] text-ink/50">
                            {invoice.periode}
                          </p>
                        </Td>
                        <Td className="whitespace-nowrap text-xs font-bold">
                          {formatCurrency(invoice.jumlah)}
                        </Td>
                        <Td className="whitespace-nowrap text-xs font-bold">
                          {formatCurrency(invoice.jumlahDibayar)}
                        </Td>
                        <Td className="whitespace-nowrap text-xs font-bold">
                          {formatCurrency(remaining)}
                        </Td>
                        <Td className="whitespace-nowrap text-xs">
                          {formatDate(invoice.jatuhTempo)}
                        </Td>
                        <Td>
                          <Badge variant={STATUS_BADGE[invoice.status]}>
                            {INVOICE_STATUS_LABELS[invoice.status]}
                          </Badge>
                        </Td>
                        <Td>
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openPayment(invoice)}
                              disabled={
                                invoice.status === "PAID" ||
                                busyId === invoice.id
                              }
                              aria-label={`Catat pembayaran ${invoice.jenis} ${invoice.studentNama}`}
                              title={
                                invoice.status === "PAID"
                                  ? "Tagihan sudah lunas"
                                  : "Catat pembayaran"
                              }
                              className={buttonStyles({
                                variant: "secondary",
                                size: "icon",
                                className: "h-8 w-8 rounded-lg",
                              })}
                            >
                              <CreditCard
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => startEdit(invoice)}
                              aria-label={`Edit tagihan ${invoice.jenis}`}
                              title="Edit tagihan"
                              className={buttonStyles({
                                variant: "outline",
                                size: "icon",
                                className: "h-8 w-8 rounded-lg",
                              })}
                            >
                              <Pencil
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeInvoice(invoice)}
                              disabled={busyId === invoice.id}
                              aria-label={`Hapus tagihan ${invoice.jenis}`}
                              title="Hapus tagihan"
                              className={buttonStyles({
                                variant: "danger",
                                size: "icon",
                                className: "h-8 w-8 rounded-lg",
                              })}
                            >
                              {busyId === invoice.id ? (
                                <Loader2
                                  className="h-3.5 w-3.5 animate-spin"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Trash2
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              )}
                            </button>
                          </div>
                        </Td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {paying ? (
        <Card id="form-pembayaran" className="scroll-mt-24 border-ink">
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle>Catat pembayaran</CardTitle>
                  <Badge variant={STATUS_BADGE[paying.status]}>
                    {INVOICE_STATUS_LABELS[paying.status]}
                  </Badge>
                </div>
                <CardDescription>
                  {paying.studentNama} · {paying.jenis} · {paying.periode}. Sisa
                  tagihan {formatCurrency(paying.jumlah - paying.jumlahDibayar)}.
                </CardDescription>
              </div>
              <button
                type="button"
                onClick={closePayment}
                aria-label="Tutup formulir pembayaran"
                className={buttonStyles({
                  variant: "outline",
                  size: "icon",
                  className: "h-8 w-8 shrink-0 rounded-lg",
                })}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </CardHeader>

          <CardContent>
            <form
              onSubmit={handlePayment}
              className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5"
            >
              <div>
                <Label htmlFor="payment-amount">Jumlah (Rp)</Label>
                <Input
                  id="payment-amount"
                  type="number"
                  min={1}
                  max={paying.jumlah - paying.jumlahDibayar}
                  step={1}
                  value={payment.jumlah}
                  onChange={(event) =>
                    updatePayment("jumlah", event.target.value)
                  }
                  required
                />
              </div>
              <div>
                <Label htmlFor="payment-method">Metode</Label>
                <Select
                  id="payment-method"
                  value={payment.metode}
                  onChange={(event) =>
                    updatePayment(
                      "metode",
                      event.target.value as PaymentMethodValue,
                    )
                  }
                >
                  {(
                    Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethodValue[]
                  ).map((method) => (
                    <option key={method} value={method}>
                      {PAYMENT_METHOD_LABELS[method]}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="payment-date">Tanggal bayar</Label>
                <Input
                  id="payment-date"
                  type="date"
                  value={payment.tanggalBayar}
                  onChange={(event) =>
                    updatePayment("tanggalBayar", event.target.value)
                  }
                  required
                />
              </div>
              <div>
                <Label htmlFor="payment-ref">Referensi</Label>
                <Input
                  id="payment-ref"
                  value={payment.referensi}
                  onChange={(event) =>
                    updatePayment("referensi", event.target.value)
                  }
                  placeholder="VA / no. kuitansi"
                  maxLength={120}
                />
              </div>
              <div className="flex items-end">
                <Button type="submit" disabled={isPaying} className="w-full">
                  {isPaying ? (
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <CreditCard className="h-4 w-4" aria-hidden="true" />
                  )}
                  Simpan pembayaran
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
