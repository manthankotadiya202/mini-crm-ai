import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Migrations use the direct (unpooled) connection when one is provided, because
    // connection poolers in transaction mode don't support the locks migrations rely on.
    // The app itself connects through DATABASE_URL (see src/lib/db.ts).
    // Optional here so `prisma generate` works without a database (for example during `npm ci`).
    url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL,
    shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL,
  },
});
