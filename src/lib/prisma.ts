import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function getConnectionString(): string {
  const raw = (process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL || "").trim();
  // Strip accidental surrounding quotes from pasted env values
  const cleaned = raw.replace(/^['"]|['"]$/g, "").trim();
  if (!cleaned) {
    throw new Error("DATABASE_URL environment variable is not set on this deployment.");
  }
  return cleaned;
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
