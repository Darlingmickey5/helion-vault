import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/src/lib/auth";
import { prisma } from "@/src/lib/prisma";
import { makeRef, toNumber } from "@/src/lib/vault";
import { distributeReferralCommissions } from "@/src/lib/referrals";
import { logAudit } from "@/src/lib/audit";

const DecisionSchema = z.object({
  decision: z.enum(["CONFIRMED", "REJECTED"]),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const { id } = await context.params;
    const parsed = DecisionSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid decision." }, { status: 400 });
    }

    const { decision } = parsed.data;

    const result = await prisma.$transaction(async (tx) => {
      const deposit = await tx.deposit.findUnique({ where: { id } });
      if (!deposit) throw new Error("NOT_FOUND");
      if (deposit.status === "CONFIRMED" || deposit.status === "REJECTED") {
        throw new Error("ALREADY_PROCESSED");
      }

      const updated = await tx.deposit.update({
        where: { id },
        data: {
          status: decision,
          confirmedAt: decision === "CONFIRMED" ? new Date() : null,
        },
      });

      let referralPaid = 0;
      if (decision === "CONFIRMED") {
        const amt = toNumber(deposit.amount);
        await tx.user.updateMany({
          where: { id: deposit.userId, status: "PENDING" },
          data: { status: "ACTIVE" },
        });

        await tx.ledgerTransaction.create({
          data: {
            userId: deposit.userId,
            type: "DEPOSIT",
            reference: deposit.externalReference || makeRef("DEP"),
            idempotencyKey: `deposit-confirm-${deposit.id}`,
            description: `Confirmed ${deposit.paymentMethod} deposit (${deposit.network || deposit.assetCode})`,
            entries: {
              create: {
                assetCode: deposit.assetCode,
                direction: "CREDIT",
                amount: amt.toFixed(6),
              },
            },
          },
        });

        await logAudit(
          deposit.userId,
          "funds",
          "deposit_confirmed",
          `Confirmed $${amt.toFixed(2)} USDT via ${deposit.network || deposit.paymentMethod}.`,
          tx
        );

        referralPaid = await distributeReferralCommissions({
          tx,
          sourceUserId: deposit.userId,
          sourceType: "DEPOSIT",
          baseAmount: amt,
          eventId: deposit.id,
        });
      } else {
        await logAudit(
          deposit.userId,
          "funds",
          "deposit_rejected",
          `Deposit request ${deposit.externalReference || deposit.id} rejected by admin.`,
          tx
        );
      }

      return { status: updated.status, referralPaid };
    });

    return NextResponse.json({
      message:
        decision === "CONFIRMED"
          ? result.referralPaid > 0
            ? `Deposit confirmed & $${result.referralPaid.toFixed(2)} referral bonuses credited.`
            : "Deposit confirmed. User balance credited."
          : "Deposit rejected.",
      status: result.status,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "NOT_FOUND") {
      return NextResponse.json({ error: "Deposit not found." }, { status: 404 });
    }
    if (error instanceof Error && error.message === "ALREADY_PROCESSED") {
      return NextResponse.json({ error: "Deposit was already processed." }, { status: 409 });
    }
    console.error("Admin deposit decision error:", error);
    return NextResponse.json({ error: "Failed to update deposit." }, { status: 500 });
  }
}