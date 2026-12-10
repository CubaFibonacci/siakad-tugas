import { z } from "zod";

import { schedulesOverlap, TIME_PATTERN } from "@/lib/schedule";
import { MAX_SEMESTER, MIN_SEMESTER } from "@/lib/semester";

const idSchema = z.string().trim().min(1, "Data wajib dipilih.").max(64);

const kodeMataKuliahSchema = z
  .string()
  .trim()
  .min(3, "Kode mata kuliah minimal 3 karakter.")
  .max(20, "Kode mata kuliah maksimal 20 karakter.")
  .regex(
    /^[A-Za-z0-9-]+$/,
    "Kode mata kuliah hanya boleh berisi huruf, angka, dan tanda hubung.",
  )
  .transform((value) => value.toUpperCase());

const namaMataKuliahSchema = z
  .string()
  .trim()
  .min(2, "Nama mata kuliah minimal 2 karakter.")
  .max(120, "Nama mata kuliah terlalu panjang.");

const sksSchema = z
  .number({ message: "SKS harus berupa angka." })
  .int("SKS harus bilangan bulat.")
  .min(1, "SKS minimal 1.")
  .max(8, "SKS maksimal 8.");

const semesterSchema = z
  .number({ message: "Semester harus berupa angka." })
  .int("Semester harus bilangan bulat.")
  .min(MIN_SEMESTER, `Semester minimal ${MIN_SEMESTER}.`)
  .max(MAX_SEMESTER, `Semester maksimal ${MAX_SEMESTER}.`);

const prodiSchema = z
  .string()
  .trim()
  .min(2, "Program studi minimal 2 karakter.")
  .max(80, "Nama program studi terlalu panjang.");

const classNamaSchema = z
  .string()
  .trim()
  .min(1, "Nama kelas wajib diisi.")
  .max(60, "Nama kelas maksimal 60 karakter.");

const timeSchema = z
  .string()
  .trim()
  .regex(TIME_PATTERN, "Jam harus menggunakan format HH:mm, contoh 08:00.");

const scheduleSchema = z
  .object({
    hari: z
      .number({ message: "Hari tidak valid." })
      .int("Hari tidak valid.")
      .min(0, "Hari tidak valid.")
      .max(6, "Hari tidak valid."),
    mulai: timeSchema,
    selesai: timeSchema,
    ruang: z
      .string()
      .trim()
      .min(1, "Ruang kelas wajib diisi.")
      .max(80, "Nama ruang maksimal 80 karakter."),
  })
  .strict()
  .refine((value) => value.mulai < value.selesai, {
    message: "Jam selesai harus setelah jam mulai.",
  });

const studentIdsSchema = z
  .array(idSchema)
  .max(500, "Terlalu banyak mahasiswa dalam satu kelas.")
  .transform((ids) => [...new Set(ids)]);

export const createCourseSchema = z
  .object({
    kode: kodeMataKuliahSchema,
    nama: namaMataKuliahSchema,
    sks: sksSchema,
    semester: semesterSchema,
    prodi: prodiSchema,
  })
  .strict();

export const updateCourseSchema = createCourseSchema;

export const createClassSchema = z
  .object({
    courseId: idSchema,
    nama: classNamaSchema,
    lecturerId: idSchema,
    schedules: z
      .array(scheduleSchema)
      .min(1, "Minimal satu jadwal kelas wajib diisi.")
      .max(7, "Maksimal 7 jadwal per kelas."),
    studentIds: studentIdsSchema,
  })
  .strict()
  .superRefine((value, ctx) => {
    for (let index = 0; index < value.schedules.length; index += 1) {
      for (
        let next = index + 1;
        next < value.schedules.length;
        next += 1
      ) {
        if (schedulesOverlap(value.schedules[index], value.schedules[next])) {
          ctx.addIssue({
            code: "custom",
            path: ["schedules", next],
            message:
              "Jadwal dalam kelas ini saling bertabrakan pada hari dan jam yang sama.",
          });
        }
      }
    }
  });

export const updateClassSchema = createClassSchema;
