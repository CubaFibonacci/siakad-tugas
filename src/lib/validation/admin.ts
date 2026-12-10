import { z } from "zod";

import { normalizePhone } from "@/lib/phone";
import { MAX_SEMESTER, MIN_SEMESTER } from "@/lib/semester";

const roleSchema = z.enum(["ADMIN", "DOSEN", "MAHASISWA", "ORTU"], {
  message: "Role tidak valid.",
});

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Format email tidak valid.")
  .max(254, "Email terlalu panjang.");

export const passwordSchema = z
  .string()
  .min(8, "Password minimal 8 karakter.")
  .max(200, "Password terlalu panjang.");

const nameSchema = z
  .string()
  .trim()
  .min(1, "Nama wajib diisi.")
  .max(120, "Nama terlalu panjang.");

const nimSchema = z
  .string()
  .trim()
  .regex(/^\d{8,20}$/, "NIM harus 8–20 digit angka.");

const nikSchema = z
  .string()
  .trim()
  .regex(/^\d{16}$/, "NIK harus 16 digit angka.");

const identifierTypeSchema = z.enum(["NIDN", "NIDK"], {
  message: "Tipe identitas dosen tidak valid.",
});

const employmentStatusSchema = z.enum(["TETAP", "KONTRAK"], {
  message: "Status kepegawaian dosen tidak valid.",
});

const fundingTypeSchema = z.enum(["BEASISWA", "MANDIRI"], {
  message: "Jenis pembiayaan mahasiswa tidak valid.",
});

const identifierNumberSchema = z
  .string()
  .trim()
  .regex(/^\d{8,20}$/, "Nomor identitas dosen harus 8–20 digit angka.");

const nidnSchema = identifierNumberSchema;

const relationIdsSchema = z
  .array(z.string().trim().min(1, "ID relasi tidak valid.").max(64))
  .max(50, "Maksimal 50 relasi dalam satu permintaan.")
  .transform((ids) => [...new Set(ids)]);

const prodiSchema = z
  .string()
  .trim()
  .min(2, "Program studi wajib diisi.")
  .max(120, "Program studi terlalu panjang.");

const semesterSchema = z
  .number()
  .int("Semester harus bilangan bulat.")
  .min(MIN_SEMESTER, `Semester minimal ${MIN_SEMESTER}.`)
  .max(MAX_SEMESTER, `Semester maksimal ${MAX_SEMESTER}.`);

const phoneSchema = z
  .string()
  .trim()
  .refine((value) => normalizePhone(value) !== null, {
    message:
      "Nomor HP tidak valid. Contoh: 0812-3456-7890 atau 6281234567890.",
  })
  .transform((value) => normalizePhone(value) ?? value);

const noHpSchema = phoneSchema;

const baseCreate = z.object({
  email: emailSchema,
  password: passwordSchema,
  role: roleSchema,
});

export const createUserSchema = z.discriminatedUnion("role", [
  baseCreate.extend({ role: z.literal("ADMIN") }).strict(),
  baseCreate
    .extend({
      role: z.literal("DOSEN"),
      nama: nameSchema,
      phone: phoneSchema.optional(),
      identifierType: identifierTypeSchema.optional(),
      identifierNumber: identifierNumberSchema.optional(),
      nidn: nidnSchema.optional(),
      employmentStatus: employmentStatusSchema.optional(),
    })
    .strict(),
  baseCreate
    .extend({
      role: z.literal("MAHASISWA"),
      nim: nimSchema,
      nik: nikSchema,
      nama: nameSchema,
      phone: phoneSchema.optional(),
      prodi: prodiSchema,
      semester: semesterSchema,
      fundingType: fundingTypeSchema.optional(),
      parentIds: relationIdsSchema.optional(),
    })
    .strict(),
  baseCreate
    .extend({
      role: z.literal("ORTU"),
      nama: nameSchema,
      phone: phoneSchema.optional(),
      noHp: noHpSchema.optional(),
      studentIds: relationIdsSchema.optional(),
    })
    .strict(),
]);

export const updateUserSchema = z
  .object({
    email: emailSchema.optional(),
    password: passwordSchema.optional(),
    role: roleSchema.optional(),
    confirmRoleChange: z.boolean().optional(),
    isActive: z.boolean().optional(),
    nama: nameSchema.optional(),
    identifierType: identifierTypeSchema.nullable().optional(),
    identifierNumber: identifierNumberSchema.nullable().optional(),
    nidn: nidnSchema.optional(),
    employmentStatus: employmentStatusSchema.optional(),
    fundingType: fundingTypeSchema.optional(),
    nim: nimSchema.optional(),
    nik: nikSchema.optional(),
    prodi: prodiSchema.optional(),
    semester: semesterSchema.optional(),
    phone: phoneSchema.optional(),
    noHp: noHpSchema.optional(),
    parentIds: relationIdsSchema.optional(),
    studentIds: relationIdsSchema.optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Tidak ada perubahan yang dikirim.",
  });

export const parentLinkSchema = z
  .object({
    parentId: z.string().trim().min(1, "Orang tua wajib dipilih.").max(64),
    studentId: z.string().trim().min(1, "Mahasiswa wajib dipilih.").max(64),
    parentName: z.string().trim().max(120).optional(),
    studentName: z.string().trim().max(120).optional(),
    confirmRelation: z.boolean().optional(),
  })
  .strict();

export const updateStudentFundingSchema = z
  .object({
    fundingType: fundingTypeSchema,
  })
  .strict();

export const userQuerySchema = z
  .object({
    q: z.string().trim().max(100).optional(),
    role: roleSchema.optional(),
  })
  .strict();
