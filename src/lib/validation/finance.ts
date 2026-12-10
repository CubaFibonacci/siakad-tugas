import { z } from "zod";

const studentIdSchema = z
  .string()
  .trim()
  .min(1, "Mahasiswa wajib dipilih.")
  .max(64);

const jenisSchema = z
  .string()
  .trim()
  .min(2, "Jenis tagihan wajib diisi.")
  .max(80, "Jenis tagihan terlalu panjang.");

const periodeSchema = z
  .string()
  .trim()
  .min(2, "Periode wajib diisi.")
  .max(80, "Periode terlalu panjang.");

const jumlahSchema = z
  .number()
  .int("Jumlah harus bilangan bulat rupiah.")
  .min(1, "Jumlah minimal Rp1.")
  .max(1_000_000_000_000, "Jumlah terlalu besar.");

const catatanSchema = z
  .string()
  .trim()
  .max(500, "Catatan maksimal 500 karakter.")
  .nullable()
  .optional();

const dateSchema = z.coerce.date({ message: "Tanggal tidak valid." });

export const createInvoiceSchema = z
  .object({
    studentId: studentIdSchema,
    jenis: jenisSchema,
    periode: periodeSchema,
    jumlah: jumlahSchema,
    jatuhTempo: dateSchema,
    catatan: catatanSchema,
  })
  .strict();

export const updateInvoiceSchema = z
  .object({
    jenis: jenisSchema.optional(),
    periode: periodeSchema.optional(),
    jumlah: jumlahSchema.optional(),
    jatuhTempo: dateSchema.optional(),
    catatan: catatanSchema,
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Tidak ada perubahan yang dikirim.",
  });

export const paymentMethodSchema = z.enum(
  ["CASH", "TRANSFER", "VIRTUAL_ACCOUNT", "OTHER"],
  { message: "Metode pembayaran tidak valid." },
);

export const createPaymentSchema = z
  .object({
    jumlah: jumlahSchema,
    metode: paymentMethodSchema.optional(),
    referensi: z
      .string()
      .trim()
      .max(120, "Referensi maksimal 120 karakter.")
      .nullable()
      .optional(),
    tanggalBayar: dateSchema.optional(),
  })
  .strict();

export const studentPaymentSchema = z
  .object({
    jumlah: jumlahSchema,
    metode: z
      .enum(["TRANSFER", "VIRTUAL_ACCOUNT", "OTHER"], {
        message: "Metode pembayaran tidak valid.",
      })
      .optional(),
  })
  .strict();
