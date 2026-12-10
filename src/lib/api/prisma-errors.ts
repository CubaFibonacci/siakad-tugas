import { Prisma } from "@prisma/client";

export function prismaErrorCode(error: unknown): string | null {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return error.code;
  }

  const code = readErrorField(error, "code");

  return typeof code === "string" && /^P\d{3,4}$/.test(code) ? code : null;
}

function readErrorField(error: unknown, field: string): unknown {
  if (typeof error !== "object" || error === null) {
    return undefined;
  }

  return (error as Record<string, unknown>)[field];
}

function errorMeta(error: unknown): Record<string, unknown> | null {
  const meta =
    error instanceof Prisma.PrismaClientKnownRequestError
      ? error.meta
      : readErrorField(error, "meta");

  return typeof meta === "object" && meta !== null
    ? (meta as Record<string, unknown>)
    : null;
}

export function uniqueConstraintFields(error: unknown): string[] {
  const target = errorMeta(error)?.target;

  if (Array.isArray(target)) {
    return target.map(String);
  }

  return typeof target === "string" ? [target] : [];
}

export function uniqueConstraintMessage(error: unknown): string {
  const fields = uniqueConstraintFields(error);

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
