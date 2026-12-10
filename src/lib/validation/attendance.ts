import { z } from "zod";

export const ATTENDANCE_STATUSES = [
  "HADIR",
  "SAKIT",
  "IZIN",
  "ALFA",
] as const;

const attendanceStatusSchema = z.enum(ATTENDANCE_STATUSES, {
  message: "Status absensi tidak valid.",
});

const studentIdSchema = z.string().trim().min(1).max(64);

const catatanSchema = z
  .string()
  .trim()
  .max(200, "Catatan maksimal 200 karakter.")
  .nullable()
  .optional();

const pertemuanSchema = z.coerce
  .number({ message: "Pertemuan harus berupa angka." })
  .int("Pertemuan harus bilangan bulat.")
  .min(1, "Pertemuan minimal 1.")
  .max(13, "Pertemuan maksimal 13.");

const tanggalSchema = z.coerce.date({
  message: "Tanggal pertemuan tidak valid.",
});

export const saveAttendanceSchema = z
  .object({
    classId: z.string().trim().min(1, "Kelas wajib dipilih.").max(64),
    pertemuan: pertemuanSchema,
    tanggal: tanggalSchema,
    entries: z
      .array(
        z
          .object({
            studentId: studentIdSchema,
            status: attendanceStatusSchema,
            catatan: catatanSchema,
          })
          .strict(),
      )
      .min(1, "Minimal satu mahasiswa harus diisi.")
      .max(200, "Terlalu banyak mahasiswa dalam satu permintaan."),
  })
  .strict()
  .superRefine((value, context) => {
    const seen = new Set<string>();
    for (const entry of value.entries) {
      if (seen.has(entry.studentId)) {
        context.addIssue({
          code: "custom",
          message: "Mahasiswa yang sama tidak boleh dikirim dua kali.",
          path: ["entries"],
        });
        return;
      }
      seen.add(entry.studentId);
    }
  });
