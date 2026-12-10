import { recordAuditEvent } from "@/lib/audit/log";
import { requireApiRole } from "@/lib/auth/api";
import { prisma } from "@/lib/prisma";
import {
  readJsonBody,
  rejectCrossOrigin,
  validationError,
} from "@/lib/api/request";
import { jsonError, jsonOk } from "@/lib/api/response";
import { getFinanceInvoices } from "@/lib/data/admin";
import { revalidateAdminData, revalidateMahasiswaData, revalidateOrtuData } from "@/lib/revalidate";
import { createInvoiceSchema } from "@/lib/validation/finance";

export async function GET() {
  const auth = await requireApiRole("ADMIN");
  if (!auth.ok) {
    return auth.response;
  }

  return jsonOk(await getFinanceInvoices());
}

export async function POST(request: Request) {
  const originError = rejectCrossOrigin(request);
  if (originError) {
    return originError;
  }

  const auth = await requireApiRole("ADMIN");
  if (!auth.ok) {
    return auth.response;
  }

  const body = await readJsonBody(request);
  if (!body.ok) {
    return jsonError("Format permintaan tidak valid.", 400);
  }

  const parsed = createInvoiceSchema.safeParse(body.value);
  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const data = parsed.data;

  const student = await prisma.student.findUnique({
    where: { id: data.studentId },
    select: { id: true, fundingType: true },
  });

  if (!student) {
    return jsonError("Mahasiswa tidak ditemukan.", 404);
  }

  if (student.fundingType === "BEASISWA") {
    return jsonError(
      "Mahasiswa penerima beasiswa tidak dapat ditagihkan. Ubah status pembiayaan menjadi Mandiri terlebih dahulu.",
      409,
    );
  }

  const invoice = await prisma.financeInvoice.create({
    data: {
      studentId: data.studentId,
      jenis: data.jenis,
      periode: data.periode,
      jumlah: data.jumlah,
      jatuhTempo: data.jatuhTempo,
      catatan: data.catatan ?? null,
    },
    select: { id: true },
  });

  await recordAuditEvent({
    action: "FINANCE_INVOICE_CREATE",
    actor: auth.user,
    entityType: "finance_invoice",
    entityId: invoice.id,
    metadata: {
      studentId: data.studentId,
      jenis: data.jenis,
      periode: data.periode,
      jumlah: data.jumlah,
    },
    request,
  });

  revalidateAdminData();
  revalidateMahasiswaData();
  revalidateOrtuData();

  return jsonOk({ id: invoice.id }, 201);
}
