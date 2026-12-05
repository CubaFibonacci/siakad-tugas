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
import { updateInvoiceSchema } from "@/lib/validation/finance";

export async function PATCH(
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

  const parsed = updateInvoiceSchema.safeParse(body.value);
  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const target = await prisma.financeInvoice.findUnique({
    where: { id },
    select: { id: true, jumlah: true, jumlahDibayar: true },
  });

  if (!target) {
    return jsonError("Tagihan tidak ditemukan.", 404);
  }

  const data = parsed.data;
  const nextJumlah = data.jumlah ?? target.jumlah;

  if (nextJumlah < target.jumlahDibayar) {
    return jsonError(
      "Jumlah tagihan tidak boleh lebih kecil dari total pembayaran yang sudah tercatat.",
      409,
    );
  }

  await prisma.financeInvoice.update({
    where: { id },
    data: {
      ...(data.jenis !== undefined ? { jenis: data.jenis } : {}),
      ...(data.periode !== undefined ? { periode: data.periode } : {}),
      ...(data.jumlah !== undefined ? { jumlah: data.jumlah } : {}),
      ...(data.jatuhTempo !== undefined
        ? { jatuhTempo: data.jatuhTempo }
        : {}),
      ...(data.catatan !== undefined ? { catatan: data.catatan } : {}),
      status: invoiceStatusFor(nextJumlah, target.jumlahDibayar),
    },
  });

  await recordAuditEvent({
    action: "FINANCE_INVOICE_UPDATE",
    actor: auth.user,
    entityType: "finance_invoice",
    entityId: id,
    metadata: {
      changedFields: Object.keys(data).sort().join(","),
    },
    request,
  });

  return jsonOk({ id });
}

export async function DELETE(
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
  const target = await prisma.financeInvoice.findUnique({
    where: { id },
    select: { id: true, studentId: true, jenis: true, periode: true },
  });

  if (!target) {
    return jsonError("Tagihan tidak ditemukan.", 404);
  }

  await prisma.financeInvoice.delete({ where: { id } });

  await recordAuditEvent({
    action: "FINANCE_INVOICE_DELETE",
    actor: auth.user,
    entityType: "finance_invoice",
    entityId: id,
    metadata: {
      studentId: target.studentId,
      jenis: target.jenis,
      periode: target.periode,
    },
    request,
  });

  return jsonOk({ id, deleted: true });
}
