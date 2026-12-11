import type { PrismaClient } from "@prisma/client";

/**
 * Sets a request-scoped user id used by Postgres RLS policies.
 * Must be called inside a transaction so SET LOCAL applies only to that transaction.
 */
export async function setRlsUserId(
  tx: Pick<PrismaClient, "$executeRaw">,
  userId: string,
): Promise<void> {
  await tx.$executeRaw`SELECT set_config('app.current_user_id', ${userId}, true)`;
}

export async function withRlsContext<T>(
  prisma: PrismaClient,
  userId: string,
  run: (tx: PrismaClient) => Promise<T>,
): Promise<T> {
  return prisma.$transaction(async (tx) => {
    await setRlsUserId(tx, userId);
    return run(tx as unknown as PrismaClient);
  });
}
