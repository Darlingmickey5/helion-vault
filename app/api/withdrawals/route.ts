import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/src/lib/auth";
import { prisma } from "@/src/lib/prisma";
import { DEFAULT_ASSET, getUserLedgerBalance, makeRef, toNumber } from "@/src/lib/vault";
import { verifyTotpCode } from "@/src/lib/totp";
import { logAudit } from "@/src/lib/audit";

const WithdrawSchema = z.object({
  amount: z.coerce.number().finite().positive().min(10).max(5_000_000),
  paymentMethod: z.enum(["CRYPTO", "BANK_TRANSFER", "CARD"]),
  network: z.string().trim().max(32).optional(),
  destination: z.string().trim().min(5).max(200),
  totpCode: z.string().trim().max(24).optional(),
});

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const parsed = WithdrawSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Enter a valid amount ($10 min) and destination." },
        { status: 400 }
      );
    }

    const { amount, paymentMethod, network, destination, totpCode } = parsed.data;

    const sec = await prisma.user.findUnique({
      where: { id: user.id },
      select: { twoFactorEnabled: true, totpSecret: true, backupCodes: true },
    });

    if (sec?.twoFactorEnabled && sec.totpSecret) {
      const clean = (totpCode || "").trim().toUpperCase();
      const okTotp = await verifyTotpCode(sec.totpSecret, clean);
      const okBackup = sec.backupCodes.includes(clean);
      if (!okTotp && !okBackup) {
        return NextResponse.json(
          { error: "Valid 2FA code required for withdrawals." },
          { status: 403 }
        );
      }
    }

    const withdrawal = await prisma.$transaction(async (tx) => {
      const balance = await getUserLedgerBalance(user.id, DEFAULT_ASSET, tx);
      if (balance < amount) throw new Error("INSUFFICIENT_BALANCE");

      const ref = makeRef("WDR");
      const created = await tx.withdrawal.create({
        data: {
          userId: user.id,
          assetCode: DEFAULT_ASSET,
          amount: amount.toFixed(6),
          paymentMethod,
          network: network || paymentMethod,
          destination,
          status: "REQUESTED",
        },
      });

      await tx.ledgerTransaction.create({
        data: {
          userId: user.id,
          type: "WITHDRAWAL",
          reference: ref,
          idempotencyKey: `withdraw-${created.id}`,
          description: `Withdrawal request to ${destination.slice(0, 18)}...`,
          entries: {
            create: {
              assetCode: DEFAULT_ASSET,
              direction: "DEBIT",
              amount: amount.toFixed(6),
            },
          },
        },
      });

      await logAudit(
        user.id,
        "funds",
        "withdrawal_requested",
        `Requested $${amount.toFixed(2)} USDT to ${destination.slice(0, 18)}...`,
        tx
      );

      return created;
    });

    return NextResponse.json(
      {
        message: "Withdrawal submitted for review.",
        withdrawal: {
          id: withdrawal.id,
          amount: toNumber(withdrawal.amount),
          status: withdrawal.status,
          destination: withdrawal.destination,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof Error && error.message === "INSUFFICIENT_BALANCE") {
      return NextResponse.json({ error: "Insufficient available balance." }, { status: 400 });
    }
    console.error("Withdrawal error:", error);
    return NextResponse.json({ error: "Unable to submit withdrawal request." }, { status: 500 });
  }
}