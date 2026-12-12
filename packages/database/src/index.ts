import { PrismaClient } from "@prisma/client";
import { isDatabaseConfigured, loadServerEnv } from "@rizdom/config";

const globalForPrisma = globalThis as unknown as { rizdomPrisma?: PrismaClient };

export function getPrisma(): PrismaClient {
  if (!isDatabaseConfigured(loadServerEnv())) {
    throw new Error("DATABASE_URL is not configured. Persistence is unavailable.");
  }
  if (!globalForPrisma.rizdomPrisma) {
    globalForPrisma.rizdomPrisma = new PrismaClient();
  }
  return globalForPrisma.rizdomPrisma;
}

export { PrismaClient };
export type { Prisma } from "@prisma/client";
export { loadPropertyAccess } from "./access";
export { setRlsUserId, withRlsContext } from "./rls";
