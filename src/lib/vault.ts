import crypto from "crypto";
import { prisma } from "@/src/lib/prisma";

export const DEFAULT_ASSET = "USDT";
export const DEFAULT_DAILY_RATE = 0.015;
export const DEFAULT_LOCK_DAYS = 7;

export const RECEIVING_ADDRESSES: Record<string, string> = {
  TRC20: process.env.WALLET_TRC20 || "TVa1HelionVaultTRC20DepositAddr99",
  ERC20: process.env.WALLET_ERC20 || "0x742d35Cc6634C0532925a3b844Bc454e4438f44e",
  BEP20: process.env.WALLET_BEP20 || "0x742d35Cc6634C0532925a3b844Bc454e4438f44e",
  ARB: process.env.WALLET_ARB || "0x742d35Cc6634C0532925a3b844Bc454e4438f44e",
  POLYGON: process.env.WALLET_POLYGON || "0x742d35Cc6634C0532925a3b844Bc454e4438f44e",
  SOL: process.env.WALLET_SOL || "Hv9k2xQpM4nRt8vWc6zJ1bY5dL3eF7gH2jK9mN4pQ8r",
};

export function toNumber(value: unknown): number {
  if (value === null || value === undefined) return 0;
  const n = Number(value.toString());
  return Number.isFinite(n) ? n : 0;
}

export function makeRef(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}

export async function getUserLedgerBalance(
  userId: string,
  assetCode = DEFAULT_ASSET,
  txClient?: Omit<typeof prisma, "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends">
): Promise<number> {
  const db = txClient ?? prisma;
  const entries = await db.ledgerEntry.findMany({
    where: {
      assetCode,
      transaction: { userId },
    },
    select: { direction: true, amount: true },
  });

  let total = 0;
  for (const e of entries) {
    const amt = toNumber(e.amount);
    total += e.direction === "CREDIT" ? amt : -amt;
  }
  return Math.max(0, Number(total.toFixed(6)));
}

export async function ensureDefaultPlan() {
  const existing = await prisma.investmentPlan.findFirst({
    where: { isActive: true },
    orderBy: { createdAt: "asc" },
  });
  if (existing) return existing;

  return prisma.investmentPlan.create({
    data: {
      name: "Core 7-Day Yield Vault",
      slug: "core-7-day-vault",
      description: "1.5% daily target rewards with 7-day principal lockup and 24-hour claims.",
      lockDays: DEFAULT_LOCK_DAYS,
      claimIntervalHours: 24,
      isActive: true,
    },
  });
}