import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function getConnectionString(): string {
  let raw = (process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL || "").trim();
  // Strip accidental `psql ` prefix or surrounding quotes when copied from Neon
  raw = raw.replace(/^psql\s+/i, "").replace(/^['"]|['"]$/g, "").trim();
  if (!raw) {
    throw new Error("DATABASE_URL environment variable is not set on this deployment.");
  }
  return raw;
}

function getPrismaClient(): PrismaClient {
  if (!globalForPrisma.prisma) {
    const adapter = new PrismaPg({ connectionString: getConnectionString() });
    globalForPrisma.prisma = new PrismaClient({ adapter });
  }
  return globalForPrisma.prisma;
}

// Lazy proxy so importing @/lib/prisma never crashes during build/module load if env is absent
export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getPrismaClient();
    const value = Reflect.get(client, prop, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
