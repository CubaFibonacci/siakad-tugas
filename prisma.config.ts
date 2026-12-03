import "dotenv/config";

import { defineConfig, env } from "prisma/config";

/**
 * Konfigurasi Prisma (menggantikan blok `prisma` di package.json yang
 * sudah deprecated).
 */
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
