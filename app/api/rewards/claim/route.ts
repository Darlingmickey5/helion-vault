import { NextResponse } from "next/server";
import { getCurrentUser } from "@/src/lib/auth";
import { prisma } from "@/src/lib/prisma";
import { DEFAULT_ASSET, DEFAULT_DAILY_RATE, makeRef, toNumber } from "@/src/lib/vault";
import { distributeReferralCommissions } from "@/src/lib/referrals";
import { logAudit } from "@/src/lib/audit";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const now = new Date();

    const result = await prisma.$transaction(async (tx) => {
      const investments = await tx.investment.findMany({
        where: { userId: user.id, status: "ACTIVE" },
        include: {
          plan: true,
          rewardAccruals: { orderBy: { periodEnd: "desc" }, take: 1 },
        },
      });

      let totalClaimed = 0;
      let positionsClaimed = 0;

      for (const inv of investments) {
        const intervalMs = inv.plan.claimIntervalHours * 60 * 60 * 1000;
        const lastEnd = inv.rewardAccruals[0]?.periodEnd ?? inv.startedAt ?? inv.createdAt;
        const elapsedMs = now.getTime() - lastEnd.getTime();
        if (elapsedMs < intervalMs) continue;

        const completedCycles = Math.floor(elapsedMs / intervalMs);
        const periodEnd = new Date(lastEnd.getTime() + completedCycles * intervalMs);
        const dailyReward = toNumber(inv.principalAmount) * DEFAULT_DAILY_RATE * completedCycles;
        if (dailyReward <= 0) continue;

        const accrual = await tx.rewardAccrual.create({
          data: {
            userId: user.id,
            investmentId: inv.id,
            assetCode: DEFAULT_ASSET,
            amount: dailyReward.toFixed(6),
            status: "CLAIMED",
            periodStart: lastEnd,
            periodEnd,
            availableAt: periodEnd,
            claimedAt: now,
          },
        });

        await tx.rewardClaim.create({
          data: {
            userId: user.id,
            assetCode: DEFAULT_ASSET,
            amount: dailyReward.toFixed(6),
            status: "CLAIMED",
            requestedAt: now,
            processedAt: now,
            rewards: { connect: { id: accrual.id } },
          },
        });

        await tx.ledgerTransaction.create({
          data: {
            userId: user.id,
            type: "REWARD_CLAIM",
            reference: makeRef("YLD"),
            idempotencyKey: `reward-${accrual.id}`,
            description: `${completedCycles}d reward claimed (${inv.plan.name})`,
            entries: {
              create: {
                assetCode: DEFAULT_ASSET,
                direction: "CREDIT",
                amount: dailyReward.toFixed(6),
              },
            },
          },
        });

        await distributeReferralCommissions({
          tx,
          sourceUserId: user.id,
          sourceType: "YIELD",
          baseAmount: dailyReward,
          eventId: accrual.id,
        });

        totalClaimed += dailyReward;
        positionsClaimed += 1;
      }

      if (totalClaimed > 0) {
        await logAudit(
          user.id,
          "funds",
          "reward_claimed",
          `Claimed $${totalClaimed.toFixed(2)} USDT across ${positionsClaimed} active vault(s).`,
          tx
        );
      }

      return { totalClaimed: Number(totalClaimed.toFixed(2)), positionsClaimed };
    });

    if (result.positionsClaimed === 0) {
      return NextResponse.json(
        { error: "No rewards are ready yet. Claims unlock every 24 hours per active vault." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      message: `Claimed $${result.totalClaimed.toFixed(2)} USDT into your available balance.`,
      ...result,
    });
  } catch (error) {
    console.error("Claim error:", error);
    return NextResponse.json({ error: "Failed to claim rewards." }, { status: 500 });
  }
}