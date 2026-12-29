import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/src/lib/auth";
import { prisma } from "@/src/lib/prisma";
import { DEFAULT_ASSET, ensureDefaultPlan, getUserLedgerBalance, makeRef, toNumber } from "@/src/lib/vault";

const InvestSchema = z.object({
  amount: z.coerce.number().finite().positive().min(10).max(5_000_000),
  planId: z.string().uuid().optional(),
});

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const parsed = InvestSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Enter a valid amount ($10 min)." }, { status: 400 });
    }

    const { amount, planId } = parsed.data;
    const plan = planId
      ? await prisma.investmentPlan.findFirst({ where: { id: planId, isActive: true } })
      : await ensureDefaultPlan();

    if (!plan) {
      return NextResponse.json({ error: "Selected vault plan is unavailable." }, { status: 404 });
    }

    const investment = await prisma.$transaction(async (tx) => {
      const balance = await getUserLedgerBalance(user.id, DEFAULT_ASSET, tx);
      if (balance < amount) {
        throw new Error("INSUFFICIENT_BALANCE");
      }

      const now = new Date();
      const unlockAt = new Date(now.getTime() + plan.lockDays * 24 * 60 * 60 * 1000);
      const ref = makeRef("VLT");

      const created = await tx.investment.create({
        data: {
          userId: user.id,
          planId: plan.id,
          assetCode: DEFAULT_ASSET,
          principalAmount: amount.toFixed(6),
          status: "ACTIVE",
          startedAt: now,
          unlockAt,
        },
      });

      await tx.ledgerTransaction.create({
        data: {
          userId: user.id,
          type: "INVESTMENT_FUNDING",
          reference: ref,
          idempotencyKey: `invest-${created.id}`,
          description: `Allocated ${amount.toFixed(2)} USDT into ${plan.name}`,
          entries: {
            create: {
              assetCode: DEFAULT_ASSET,
              direction: "DEBIT",
              amount: amount.toFixed(6),
            },
          },
        },
      });

      return created;
    });

    return NextResponse.json(
      {
        message: "Capital allocated to vault successfully.",
        investment: {
          id: investment.id,
          principalAmount: toNumber(investment.principalAmount),
          status: investment.status,
          startedAt: investment.startedAt?.toISOString(),
          unlockAt: investment.unlockAt?.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof Error && error.message === "INSUFFICIENT_BALANCE") {
      return NextResponse.json(
        { error: "Insufficient available balance. Fund your account first." },
        { status: 400 }
      );
    }
    console.error("Investment error:", error);
    return NextResponse.json({ error: "Unable to create vault position." }, { status: 500 });
  }
}