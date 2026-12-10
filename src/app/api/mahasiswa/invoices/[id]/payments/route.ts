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
import { revalidateMahasiswaData, revalidateOrtuData } from "@/lib/revalidate";
import { studentPaymentSchema } from "@/lib/validation/finance";

function simulationReference(
  invoiceId: string,
  metode: "TRANSFER" | "VIRTUAL_ACCOUNT" | "OTHER",
): string {
  const suffix = invoiceId.slice(-8).toUpperCase();

  if (metode === "VIRTUAL_ACCOUNT") {
    return `VA-${suffix}`;
  }
  if (metode === "TRANSFER") {
    return `TRF-${suffix}-${Date.now().toString().slice(-6)}`;
  }
  return `SIM-${suffix}-${Date.now().toString().slice(-6)}`;
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const originError = rejectCrossOrigin(request);
  if (originError) {
    return originError;
  }

  const auth = await requireApiRole("MAHASISWA");
  if (!auth.ok) {
    return auth.response;
  }

  if (!auth.user.studentId) {
    return jsonError("Profil mahasiswa tidak ditemukan.", 403);
  }

  const { id } = await params;
  const body = await readJsonBody(request);
  if (!body.ok) {
    return jsonError("Format permintaan tidak valid.", 400);
  }

  const parsed = studentPaymentSchema.safeParse(body.value);
  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const invoice = await prisma.financeInvoice.findFirst({
    where: { id, studentId: auth.user.studentId },
    select: {
      id: true,
      jumlah: true,
      jumlahDibayar: true,
      student: { select: { fundingType: true } },
    },
  });

  if (!invoice) {
    return jsonError("Tagihan tidak ditemukan untuk akun Anda.", 404);
  }

  if (invoice.student.fundingType === "BEASISWA") {
    return jsonError(
      "Status beasiswa aktif. Tagihan Anda sudah dibebaskan otomatis.",
      409,
    );
  }

  const remaining = invoice.jumlah - invoice.jumlahDibayar;
  if (remaining <= 0) {
    return jsonError("Tagihan ini sudah lunas.", 409);
  }

  const jumlah = parsed.data.jumlah;
  if (jumlah > remaining) {
    return jsonError(
      `Pembayaran melebihi sisa tagihan (Rp${remaining.toLocaleString("id-ID")}).`,
      409,
    );
  }

  const metode = parsed.data.metode ?? "VIRTUAL_ACCOUNT";
  const referensi = simulationReference(invoice.id, metode);
  const nextPaid = invoice.jumlahDibayar + jumlah;
  const nextStatus = invoiceStatusFor(invoice.jumlah, nextPaid);

  const payment = await prisma.$transaction(async (tx) => {
    const created = await tx.financePayment.create({
      data: {
        invoiceId: invoice.id,
        jumlah,
        metode,
        referensi,
      },
      select: { id: true },
    });

    await tx.financeInvoice.update({
      where: { id: invoice.id },
      data: {
        jumlahDibayar: nextPaid,
        status: nextStatus,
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
      invoiceId: invoice.id,
      jumlah,
      metode,
      source: "MAHASISWA",
    },
    request,
  });

  revalidateMahasiswaData();
  revalidateOrtuData();

  return jsonOk(
    {
      id: payment.id,
      status: nextStatus,
      jumlahDibayar: nextPaid,
      referensi,
    },
    201,
  );
}
