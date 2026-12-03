import { PrismaClient } from "@prisma/client";

/**
 * Prisma Client singleton.
 *
 * Saat `next dev` melakukan hot reload, modul dapat dievaluasi ulang.
 * Menyimpan instance di `globalThis` mencegah pembuatan koneksi baru terus-menerus.
 */
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["warn", "error"]
        : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
