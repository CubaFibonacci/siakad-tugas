import { Prisma } from "@prisma/client";

export function prismaErrorCode(error: unknown): string | null {
  return error instanceof Prisma.PrismaClientKnownRequestError
    ? error.code
    : null;
}

export function uniqueConstraintMessage(error: unknown): string {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) {
    return "Data unik sudah digunakan.";
  }

  const target = error.meta?.target;
  const fields = Array.isArray(target)
    ? target.map(String)
    : typeof target === "string"
      ? [target]
      : [];

  if (fields.some((field) => field.includes("email"))) {
    return "Email sudah digunakan.";
  }
  if (fields.some((field) => field.includes("nim"))) {
    return "NIM sudah digunakan.";
  }
  if (fields.some((field) => field.includes("nik"))) {
    return "NIK sudah digunakan.";
  }
  if (
    fields.some(
      (field) => field.includes("nidn") || field.includes("identifierNumber"),
    )
  ) {
    return "Nomor identitas dosen (NIDN/NIDK) sudah digunakan.";
  }

  return "Data unik sudah digunakan.";
}
