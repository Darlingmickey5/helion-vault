import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/src/lib/auth";
import { prisma } from "@/src/lib/prisma";
import { DEFAULT_ASSET, makeRef, toNumber } from "@/src/lib/vault";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const now = new Date();

    const released = await prisma.$transaction(async (tx) => {
      const inv = await tx.investment.findFirst({
        where: { id, userId: user.id, status: "ACTIVE" },
      });

      if (!inv) {
        throw new Error("NOT_FOUND");
      }

      if (inv.unlockAt && inv.unlockAt.getTime() > now.getTime()) {
        throw new Error("LOCKED");
      }

      const principal = toNumber(inv.principalAmount);

      await tx.investment.update({
        where: { id: inv.id },
        data: { status: "MATURED" },
      });

      await tx.ledgerTransaction.create({
        data: {
          userId: user.id,
          type: "REVERSAL",
          reference: makeRef("UNL"),
          idempotencyKey: `unlock-${inv.id}`,
          description: `Matured vault principal released (${principal.toFixed(2)} USDT)`,
          entries: {
            create: {
              assetCode: DEFAULT_ASSET,
              direction: "CREDIT",
              amount: principal.toFixed(6),
            },
          },
        },
      });

      return principal;
    });

    return NextResponse.json({
      message: `Unlocked $${released.toFixed(2)} USDT back to your available balance.`,
      amount: released,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "NOT_FOUND") {
      return NextResponse.json({ error: "Active vault position not found." }, { status: 404 });
    }
    if (error instanceof Error && error.message === "LOCKED") {
      return NextResponse.json({ error: "This position is still inside its lockup window." }, { status: 400 });
    }
    console.error("Unlock error:", error);
    return NextResponse.json({ error: "Failed to unlock principal." }, { status: 500 });
  }
}