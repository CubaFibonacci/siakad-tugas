import { z } from "zod";

export const ACADEMIC_EVENT_TYPES = [
  "KRS",
  "UTS",
  "UAS",
  "LIBUR",
  "EVENT",
] as const;

export const academicEventTypeSchema = z.enum(ACADEMIC_EVENT_TYPES, {
  message: "Tipe event akademik tidak valid.",
});

const judulSchema = z
  .string()
  .trim()
  .min(3, "Judul event minimal 3 karakter.")
  .max(160, "Judul event terlalu panjang.");

const deskripsiSchema = z
  .string()
  .trim()
  .max(1000, "Deskripsi maksimal 1000 karakter.")
  .nullable()
  .optional();

const lokasiSchema = z
  .string()
  .trim()
  .max(160, "Lokasi maksimal 160 karakter.")
  .nullable()
  .optional();

const dateSchema = z.coerce.date({ message: "Tanggal tidak valid." });

export const createAcademicEventSchema = z
  .object({
    judul: judulSchema,
    deskripsi: deskripsiSchema,
    tipe: academicEventTypeSchema,
    mulai: dateSchema,
    selesai: dateSchema.nullable().optional(),
    lokasi: lokasiSchema,
  })
  .strict()
  .superRefine((value, context) => {
    if (value.selesai && value.selesai < value.mulai) {
      context.addIssue({
        code: "custom",
        message: "Tanggal selesai tidak boleh sebelum tanggal mulai.",
        path: ["selesai"],
      });
    }
  });

export const updateAcademicEventSchema = z
  .object({
    judul: judulSchema.optional(),
    deskripsi: deskripsiSchema,
    tipe: academicEventTypeSchema.optional(),
    mulai: dateSchema.optional(),
    selesai: dateSchema.nullable().optional(),
    lokasi: lokasiSchema,
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Tidak ada perubahan yang dikirim.",
  })
  .superRefine((value, context) => {
    if (value.selesai && value.mulai && value.selesai < value.mulai) {
      context.addIssue({
        code: "custom",
        message: "Tanggal selesai tidak boleh sebelum tanggal mulai.",
        path: ["selesai"],
      });
    }
  });
