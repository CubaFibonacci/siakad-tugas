import { z } from "zod";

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

const identifierNumberSchema = z
  .string()
  .trim()
  .regex(/^\d{8,20}$/, "Nomor identitas dosen harus 8–20 digit angka.");

/** Alias lama agar klien/API versi sebelumnya tetap kompatibel. */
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
  .min(1, "Semester minimal 1.")
  .max(14, "Semester maksimal 14.");

const noHpSchema = z
  .string()
  .trim()
  .regex(/^[0-9+\-\s]{8,20}$/, "Nomor HP tidak valid.");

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
      identifierType: identifierTypeSchema.optional(),
      identifierNumber: identifierNumberSchema.optional(),
      nidn: nidnSchema.optional(),
    })
    .strict(),
  baseCreate
    .extend({
      role: z.literal("MAHASISWA"),
      nim: nimSchema,
      nik: nikSchema,
      nama: nameSchema,
      prodi: prodiSchema,
      semester: semesterSchema,
      parentIds: relationIdsSchema.optional(),
    })
    .strict(),
  baseCreate
    .extend({
      role: z.literal("ORTU"),
      nama: nameSchema,
      noHp: noHpSchema,
      studentIds: relationIdsSchema.optional(),
    })
    .strict(),
]);

export const updateUserSchema = z
  .object({
    email: emailSchema.optional(),
    password: passwordSchema.optional(),
    role: roleSchema.optional(),
    /** Wajib true saat role berubah; memaksa konfirmasi eksplisit dari UI. */
    confirmRoleChange: z.boolean().optional(),
    isActive: z.boolean().optional(),
    nama: nameSchema.optional(),
    identifierType: identifierTypeSchema.nullable().optional(),
    identifierNumber: identifierNumberSchema.nullable().optional(),
    nidn: nidnSchema.optional(),
    nim: nimSchema.optional(),
    nik: nikSchema.optional(),
    prodi: prodiSchema.optional(),
    semester: semesterSchema.optional(),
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
  })
  .strict();

export const userQuerySchema = z
  .object({
    q: z.string().trim().max(100).optional(),
    role: roleSchema.optional(),
  })
  .strict();
