import crypto from "crypto";
import { prisma } from "@/src/lib/prisma";
import { DEFAULT_ASSET, makeRef } from "@/src/lib/vault";
import { logAudit } from "@/src/lib/audit";

type TxClient = Omit<
  typeof prisma,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
>;

export const REFERRAL_RATES = {
  DEPOSIT: { 1: 0.05, 2: 0.02, 3: 0.01 } as Record<number, number>,
  YIELD: { 1: 0.08, 2: 0.04, 3: 0.02 } as Record<number, number>,
};

export function generateReferralCode(): string {
  return `HLN-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

export async function ensureReferralCode(userId: string): Promise<string> {
  const existing = await prisma.user.findUnique({
    where: { id: userId },
    select: { referralCode: true },
  });
  if (existing?.referralCode) return existing.referralCode;

  for (let i = 0; i < 6; i++) {
    const code = generateReferralCode();
    const collision = await prisma.user.findUnique({ where: { referralCode: code } });
    if (!collision) {
      await prisma.user.update({ where: { id: userId }, data: { referralCode: code } });
      return code;
    }
  }
  const fallback = `HLN-${userId.slice(0, 6).toUpperCase()}`;
  await prisma.user.update({ where: { id: userId }, data: { referralCode: fallback } });
  return fallback;
}

export async function distributeReferralCommissions({
  tx,
  sourceUserId,
  sourceType,
  baseAmount,
  eventId,
}: {
  tx: TxClient;
  sourceUserId: string;
  sourceType: "DEPOSIT" | "YIELD";
  baseAmount: number;
  eventId: string;
}): Promise<number> {
  if (baseAmount <= 0) return 0;

  const visited = new Set<string>([sourceUserId]);
  let currentId: string | null = sourceUserId;
  let totalPaid = 0;

  for (let tier = 1; tier <= 3; tier++) {
    const current: { referredById: string | null } | null = await tx.user.findUnique({
      where: { id: currentId! },
      select: { referredById: true },
    });
    const sponsorId: string | null = current?.referredById ?? null;
    if (!sponsorId || visited.has(sponsorId)) break;
    visited.add(sponsorId);

    const rate = REFERRAL_RATES[sourceType][tier] ?? 0;
    const commission = Number((baseAmount * rate).toFixed(6));
    if (commission > 0) {
      const ref = makeRef(`AFF${tier}`);
      const idempotencyKey = `ref-${sourceType.toLowerCase()}-${eventId}-t${tier}`;

      await tx.referralCommission.create({
        data: {
          sponsorId,
          sourceUserId,
          tier,
          sourceType,
          baseAmount: baseAmount.toFixed(6),
          commissionAmount: commission.toFixed(6),
          rate: rate.toFixed(6),
          reference: ref,
          idempotencyKey,
        },
      });

      await tx.ledgerTransaction.create({
        data: {
          userId: sponsorId,
          type: "REALIZED_RETURN",
          reference: ref,
          idempotencyKey: `ledger-${idempotencyKey}`,
          description: `Tier ${tier} referral ${sourceType === "DEPOSIT" ? "deposit bonus" : "yield share"} (${(rate * 100).toFixed(0)}%)`,
          entries: {
            create: {
              assetCode: DEFAULT_ASSET,
              direction: "CREDIT",
              amount: commission.toFixed(6),
            },
          },
        },
      });

      await logAudit(
        sponsorId,
        "affiliate",
        `tier${tier}_${sourceType.toLowerCase()}_commission`,
        `Earned $${commission.toFixed(2)} USDT (${(rate * 100).toFixed(0)}%) from Tier ${tier} ${sourceType.toLowerCase()}.`,
        tx
      );
      totalPaid += commission;
    }

    currentId = sponsorId;
  }

  return totalPaid;
}