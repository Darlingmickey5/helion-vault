import { prisma } from "@/src/lib/prisma";

type TxClient = Omit<
  typeof prisma,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
>;

export async function logAudit(
  userId: string,
  category: "auth" | "security" | "funds" | "affiliate" | "admin",
  event: string,
  detail: string,
  tx?: TxClient
) {
  const db = tx ?? prisma;
  await db.auditLog.create({
    data: { userId, category, event, detail },
  });
}