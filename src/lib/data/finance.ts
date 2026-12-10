import "server-only";

import type { Prisma } from "@prisma/client";

import { SCHOLARSHIP_WAIVER_NOTE } from "@/lib/finance";

type TransactionClient = Prisma.TransactionClient;

function withWaiverNote(note: string | null): string {
  if (note?.includes(SCHOLARSHIP_WAIVER_NOTE)) {
    return note;
  }

  return [note, SCHOLARSHIP_WAIVER_NOTE].filter(Boolean).join("\n");
}

/**
 * Melunasi seluruh tagihan mahasiswa penerima beasiswa.
 *
 * Total tagihan tetap disimpan sebagai riwayat, tetapi sisa tagihan dibuat nol
 * dengan menandai jumlah dibayar sama dengan jumlah tagihan dan status PAID.
 * Catatan waiver ditambahkan agar Admin/Mahasiswa tahu alasan pelunasan.
 */
export async function settleScholarshipInvoices(
  tx: TransactionClient,
  studentId: string,
): Promise<number> {
  const invoices = await tx.financeInvoice.findMany({
    where: { studentId },
    select: {
      id: true,
      jumlah: true,
      jumlahDibayar: true,
      status: true,
      catatan: true,
    },
  });

  let settled = 0;

  for (const invoice of invoices) {
    const alreadySettled =
      invoice.status === "PAID" && invoice.jumlahDibayar >= invoice.jumlah;

    if (alreadySettled && invoice.catatan?.includes(SCHOLARSHIP_WAIVER_NOTE)) {
      continue;
    }

    await tx.financeInvoice.update({
      where: { id: invoice.id },
      data: {
        jumlahDibayar: invoice.jumlah,
        status: "PAID",
        catatan: withWaiverNote(invoice.catatan),
      },
    });

    if (!alreadySettled) {
      settled += 1;
    }
  }

  return settled;
}
