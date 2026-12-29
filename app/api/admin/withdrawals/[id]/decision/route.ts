import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/src/lib/auth";
import { prisma } from "@/src/lib/prisma";
import { makeRef, toNumber } from "@/src/lib/vault";

const DecisionSchema = z.object({
  decision: z.enum(["PAID", "REJECTED"]),
  adminNote: z.string().trim().max(240).optional(),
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

    const { decision, adminNote } = parsed.data;

    const result = await prisma.$transaction(async (tx) => {
      const withdrawal = await tx.withdrawal.findUnique({ where: { id } });
      if (!withdrawal) throw new Error("NOT_FOUND");
      if (withdrawal.status === "PAID" || withdrawal.status === "REJECTED") {
        throw new Error("ALREADY_PROCESSED");
      }

      const updated = await tx.withdrawal.update({
        where: { id },
        data: {
          status: decision,
          adminNote: adminNote || null,
          processedAt: new Date(),
        },
      });

      if (decision === "REJECTED") {
        const amt = toNumber(withdrawal.amount);
        await tx.ledgerTransaction.create({
          data: {
            userId: withdrawal.userId,
            type: "REVERSAL",
            reference: makeRef("REV"),
            idempotencyKey: `withdrawal-reject-${withdrawal.id}`,
            description: `Refund for rejected withdrawal (${withdrawal.destination.slice(0, 18)}...)`,
            entries: {
              create: {
                assetCode: withdrawal.assetCode,
                direction: "CREDIT",
                amount: amt.toFixed(6),
              },
            },
          },
        });
      }

      return updated;
    });

    return NextResponse.json({
      message:
        decision === "PAID"
          ? "Withdrawal marked as paid."
          : "Withdrawal rejected and funds refunded to user balance.",
      status: result.status,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "NOT_FOUND") {
      return NextResponse.json({ error: "Withdrawal not found." }, { status: 404 });
    }
    if (error instanceof Error && error.message === "ALREADY_PROCESSED") {
      return NextResponse.json({ error: "Withdrawal was already processed." }, { status: 409 });
    }
    console.error("Admin withdrawal decision error:", error);
    return NextResponse.json({ error: "Failed to update withdrawal." }, { status: 500 });
  }
}