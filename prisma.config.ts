import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Fallback allows `prisma generate` to run before a local .env is configured
    url: process.env.DATABASE_URL ?? "postgresql://bam:bam_password@localhost:5432/bam?schema=public",
  },
});
