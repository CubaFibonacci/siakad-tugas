import { recordAuditEvent } from "@/lib/audit/log";
import { requireApiRole } from "@/lib/auth/api";
import { prisma } from "@/lib/prisma";
import {
  readJsonBody,
  rejectCrossOrigin,
  validationError,
} from "@/lib/api/request";
import { jsonError, jsonOk } from "@/lib/api/response";
import { invoiceStatusFor } from "@/lib/finance";
import { revalidateDashboardData } from "@/lib/revalidate";
import { createPaymentSchema } from "@/lib/validation/finance";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const originError = rejectCrossOrigin(request);
  if (originError) {
    return originError;
  }

  const auth = await requireApiRole("ADMIN");
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await params;
  const body = await readJsonBody(request);
  if (!body.ok) {
    return jsonError("Format permintaan tidak valid.", 400);
  }

  const parsed = createPaymentSchema.safeParse(body.value);
  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const invoice = await prisma.financeInvoice.findUnique({
    where: { id },
    select: {
      id: true,
      jumlah: true,
      jumlahDibayar: true,
      status: true,
      student: { select: { fundingType: true } },
    },
  });

  if (!invoice) {
    return jsonError("Tagihan tidak ditemukan.", 404);
  }

  if (invoice.student.fundingType === "BEASISWA") {
    return jsonError(
      "Tagihan mahasiswa penerima beasiswa sudah dibebaskan otomatis.",
      409,
    );
  }

  const remaining = invoice.jumlah - invoice.jumlahDibayar;
  if (remaining <= 0) {
    return jsonError("Tagihan ini sudah lunas.", 409);
  }

  if (parsed.data.jumlah > remaining) {
    return jsonError(
      `Pembayaran melebihi sisa tagihan (Rp${remaining.toLocaleString("id-ID")}).`,
      409,
    );
  }

  const nextPaid = invoice.jumlahDibayar + parsed.data.jumlah;
  const payment = await prisma.$transaction(async (tx) => {
    const created = await tx.financePayment.create({
      data: {
        invoiceId: id,
        jumlah: parsed.data.jumlah,
        metode: parsed.data.metode ?? "TRANSFER",
        referensi: parsed.data.referensi ?? null,
        ...(parsed.data.tanggalBayar
          ? { tanggalBayar: parsed.data.tanggalBayar }
          : {}),
      },
      select: { id: true },
    });

    await tx.financeInvoice.update({
      where: { id },
      data: {
        jumlahDibayar: nextPaid,
        status: invoiceStatusFor(invoice.jumlah, nextPaid),
      },
    });

    return created;
  });

  await recordAuditEvent({
    action: "FINANCE_PAYMENT_CREATE",
    actor: auth.user,
    entityType: "finance_payment",
    entityId: payment.id,
    metadata: {
      invoiceId: id,
      jumlah: parsed.data.jumlah,
      metode: parsed.data.metode ?? "TRANSFER",
    },
    request,
  });

  revalidateDashboardData();

  return jsonOk(
    { id: payment.id, status: invoiceStatusFor(invoice.jumlah, nextPaid) },
    201,
  );
}
