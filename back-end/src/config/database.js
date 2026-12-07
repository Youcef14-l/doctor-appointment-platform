import { PrismaClient } from "@prisma/client";
import { env } from "./env.js";

const globalForPrisma = globalThis;

/**
 * Singleton Prisma Client instance.
 * Reusing a single client prevents exhausting Supabase connection pool limits
 * during development hot reloads.
 */
export const prisma =
  globalForPrisma.__masantePrisma ||
  new PrismaClient({
    log: env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (env.NODE_ENV !== "production") {
  globalForPrisma.__masantePrisma = prisma;
}

export async function verifyDatabaseConnection() {
  await prisma.$queryRaw`SELECT 1`;
}

export async function disconnectDatabase() {
  await prisma.$disconnect();
}
