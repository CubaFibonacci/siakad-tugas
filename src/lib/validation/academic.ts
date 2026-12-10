import { z } from "zod";

import { MAX_SEMESTER, MIN_SEMESTER } from "@/lib/semester";

const studentIdSchema = z
  .string()
  .trim()
  .min(1, "Mahasiswa wajib dipilih.")
  .max(64);

const lecturerIdSchema = z
  .string()
  .trim()
  .min(1, "Dosen wajib dipilih.")
  .max(64);

const mataKuliahSchema = z
  .string()
  .trim()
  .min(2, "Mata kuliah wajib diisi.")
  .max(120, "Nama mata kuliah terlalu panjang.");

const nilaiAngkaSchema = z
  .number()
  .int("Nilai harus bilangan bulat.")
  .min(0, "Nilai minimal 0.")
  .max(100, "Nilai maksimal 100.");

const semesterSchema = z
  .number()
  .int("Semester harus bilangan bulat.")
  .min(MIN_SEMESTER, `Semester minimal ${MIN_SEMESTER}.`)
  .max(MAX_SEMESTER, `Semester maksimal ${MAX_SEMESTER}.`);

const classIdSchema = z.string().trim().min(1).max(64);

export const createGradeSchema = z
  .object({
    studentId: studentIdSchema,
    classId: classIdSchema.optional(),
    mataKuliah: mataKuliahSchema,
    nilaiAngka: nilaiAngkaSchema,
    semester: semesterSchema,
  })
  .strict();

export const updateGradeSchema = z
  .object({
    mataKuliah: mataKuliahSchema.optional(),
    nilaiAngka: nilaiAngkaSchema.optional(),
    semester: semesterSchema.optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Tidak ada perubahan yang dikirim.",
  });

export const createAdminGradeSchema = z
  .object({
    studentId: studentIdSchema,
    lecturerId: lecturerIdSchema,
    classId: classIdSchema.optional(),
    mataKuliah: mataKuliahSchema,
    nilaiAngka: nilaiAngkaSchema,
    semester: semesterSchema,
  })
  .strict();

export const updateAdminGradeSchema = z
  .object({
    studentId: studentIdSchema.optional(),
    lecturerId: lecturerIdSchema.optional(),
    mataKuliah: mataKuliahSchema.optional(),
    nilaiAngka: nilaiAngkaSchema.optional(),
    semester: semesterSchema.optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Tidak ada perubahan yang dikirim.",
  });

export const categorySchema = z.enum(
  ["POSITIF", "PELANGGARAN", "CATATAN"],
  { message: "Kategori perilaku tidak valid." },
);

const tanggalSchema = z.coerce
  .date({ message: "Tanggal tidak valid." })
  .refine((date) => !Number.isNaN(date.getTime()), "Tanggal tidak valid.")
  .refine(
    (date) =>
      date >= new Date("2000-01-01T00:00:00Z") &&
      date <= new Date("2100-12-31T23:59:59Z"),
    "Tanggal di luar rentang yang diizinkan.",
  );

const deskripsiSchema = z
  .string()
  .trim()
  .min(3, "Deskripsi minimal 3 karakter.")
  .max(500, "Deskripsi maksimal 500 karakter.");

export const createBehaviorSchema = z
  .object({
    studentId: studentIdSchema,
    tanggal: tanggalSchema,
    kategori: categorySchema,
    deskripsi: deskripsiSchema,
  })
  .strict();

export const updateBehaviorSchema = z
  .object({
    tanggal: tanggalSchema.optional(),
    kategori: categorySchema.optional(),
    deskripsi: deskripsiSchema.optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Tidak ada perubahan yang dikirim.",
  });

const judulTugasSchema = z
  .string()
  .trim()
  .min(3, "Judul tugas minimal 3 karakter.")
  .max(160, "Judul tugas terlalu panjang.");

const deskripsiTugasSchema = z
  .string()
  .trim()
  .max(1000, "Deskripsi tugas maksimal 1000 karakter.");

export const createAssignmentSchema = z
  .object({
    classId: classIdSchema,
    judul: judulTugasSchema,
    deskripsi: deskripsiTugasSchema.optional(),
    deadline: tanggalSchema,
  })
  .strict();

export const updateAssignmentSchema = z
  .object({
    classId: classIdSchema.optional(),
    judul: judulTugasSchema.optional(),
    deskripsi: deskripsiTugasSchema.optional(),
    deadline: tanggalSchema.optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Tidak ada perubahan yang dikirim.",
  });
