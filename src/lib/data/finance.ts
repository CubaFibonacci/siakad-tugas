import "server-only";

import type { Prisma } from "@prisma/client";

import { SCHOLARSHIP_WAIVER_NOTE } from "@/lib/finance";

type TransactionClient = Prisma.TransactionClient;

export function withWaiverNote(note: string | null): string {
  if (note?.includes(SCHOLARSHIP_WAIVER_NOTE)) {
    return note;
  }

  return [note, SCHOLARSHIP_WAIVER_NOTE].filter(Boolean).join("\n");
}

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
