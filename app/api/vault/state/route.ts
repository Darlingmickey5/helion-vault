import { NextResponse } from "next/server";
import { getCurrentUser } from "@/src/lib/auth";
import { prisma } from "@/src/lib/prisma";
import {
  DEFAULT_DAILY_RATE,
  ensureDefaultPlan,
  getUserLedgerBalance,
  RECEIVING_ADDRESSES,
  toNumber,
} from "@/src/lib/vault";
import { ensureReferralCode, REFERRAL_RATES } from "@/src/lib/referrals";

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return email;
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const [defaultPlan, referralCode] = await Promise.all([
      ensureDefaultPlan(),
      ensureReferralCode(user.id),
    ]);

    const [
      availableBalance,
      userMeta,
      plans,
      investments,
      deposits,
      withdrawals,
      ledgerTransactions,
      rewardAccruals,
      commissions,
      whitelistedAddresses,
      auditLogs,
      tier1Users,
    ] = await Promise.all([
      getUserLedgerBalance(user.id),
      prisma.user.findUnique({
        where: { id: user.id },
        select: { twoFactorEnabled: true, backupCodes: true },
      }),
      prisma.investmentPlan.findMany({ where: { isActive: true }, orderBy: { lockDays: "asc" } }),
      prisma.investment.findMany({
        where: { userId: user.id },
        include: { plan: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.deposit.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
      prisma.withdrawal.findMany({
        where: { userId: user.id },
        orderBy: { requestedAt: "desc" },
        take: 50,
      }),
      prisma.ledgerTransaction.findMany({
        where: { userId: user.id },
        include: { entries: true },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      prisma.rewardAccrual.findMany({
        where: { userId: user.id },
        orderBy: { periodStart: "desc" },
        take: 100,
      }),
      prisma.referralCommission.findMany({
        where: { sponsorId: user.id },
        include: { sourceUser: { select: { fullName: true, email: true } } },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      prisma.whitelistedAddress.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
      }),
      prisma.auditLog.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 40,
      }),
      prisma.user.findMany({
        where: { referredById: user.id },
        select: {
          id: true,
          fullName: true,
          email: true,
          status: true,
          createdAt: true,
          investments: { select: { principalAmount: true, status: true } },
        },
      }),
    ]);

    const tier1Ids = tier1Users.map((u) => u.id);
    const tier2Users = tier1Ids.length
      ? await prisma.user.findMany({
          where: { referredById: { in: tier1Ids } },
          select: {
            id: true,
            fullName: true,
            email: true,
            status: true,
            createdAt: true,
            investments: { select: { principalAmount: true, status: true } },
          },
        })
      : [];

    const tier2Ids = tier2Users.map((u) => u.id);
    const tier3Users = tier2Ids.length
      ? await prisma.user.findMany({
          where: { referredById: { in: tier2Ids } },
          select: {
            id: true,
            fullName: true,
            email: true,
            status: true,
            createdAt: true,
            investments: { select: { principalAmount: true, status: true } },
          },
        })
      : [];

    const commBySource = new Map<string, number>();
    let totalAffiliateEarned = 0;
    for (const c of commissions) {
      const amt = toNumber(c.commissionAmount);
      totalAffiliateEarned += amt;
      commBySource.set(c.sourceUserId, (commBySource.get(c.sourceUserId) ?? 0) + amt);
    }

    const mapMember = (
      u: (typeof tier1Users)[number],
      tier: 1 | 2 | 3
    ) => ({
      id: u.id,
      name: u.fullName || u.email.split("@")[0],
      email: maskEmail(u.email),
      tier,
      status: u.status,
      joinedAt: u.createdAt.toISOString(),
      activePrincipal: u.investments
        .filter((i) => i.status === "ACTIVE")
        .reduce((s, i) => s + toNumber(i.principalAmount), 0),
      commissionGenerated: commBySource.get(u.id) ?? 0,
    });

    const affiliates = [
      ...tier1Users.map((u) => mapMember(u, 1)),
      ...tier2Users.map((u) => mapMember(u, 2)),
      ...tier3Users.map((u) => mapMember(u, 3)),
    ];

    const activePrincipal = investments
      .filter((i) => i.status === "ACTIVE")
      .reduce((sum, i) => sum + toNumber(i.principalAmount), 0);

    const totalRewardsClaimed = rewardAccruals
      .filter((r) => r.status === "CLAIMED")
      .reduce((sum, r) => sum + toNumber(r.amount), 0);

    const pendingDepositsTotal = deposits
      .filter((d) => d.status === "PENDING" || d.status === "CONFIRMING")
      .reduce((sum, d) => sum + toNumber(d.amount), 0);

    const nowMs = Date.now();
    const confirmedDeps = deposits.filter((d) => d.status === "CONFIRMED");
    const latestConfirmedRail = confirmedDeps[0]
      ? (confirmedDeps[0].network || confirmedDeps[0].paymentMethod || confirmedDeps[0].assetCode)
      : "USDT";

    const railTotals = new Map<string, number>();
    let totalConfirmedDep = 0;
    for (const d of confirmedDeps) {
      const amt = toNumber(d.amount);
      totalConfirmedDep += amt;
      const key = d.network || d.paymentMethod || d.assetCode;
      railTotals.set(key, (railTotals.get(key) ?? 0) + amt);
    }
    const capitalByRail = Array.from(railTotals.entries())
      .map(([rail, amount]) => ({
        rail,
        amount: Number(amount.toFixed(2)),
        pct: totalConfirmedDep > 0 ? Number(((amount / totalConfirmedDep) * 100).toFixed(1)) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    const enrichedInvestments = investments.map((i) => {
      const startedMs = (i.startedAt ?? i.createdAt).getTime();
      const endMs =
        i.status === "ACTIVE"
          ? nowMs
          : i.unlockAt
          ? Math.min(nowMs, i.unlockAt.getTime())
          : nowMs;
      const elapsedMs = Math.max(0, endMs - startedMs);
      const intervalMs = (i.plan.claimIntervalHours || 24) * 3_600_000;
      const principal = toNumber(i.principalAmount);
      const accruedProfit = Number(
        (principal * DEFAULT_DAILY_RATE * (elapsedMs / 86_400_000)).toFixed(2)
      );
      const isUnlocked =
        i.status !== "ACTIVE"
          ? true
          : i.unlockAt
          ? i.unlockAt.getTime() <= nowMs
          : false;
      const cycles = Math.floor(elapsedMs / intervalMs);
      return {
        id: i.id,
        planName: i.plan.name,
        assetCode: i.assetCode,
        rail: latestConfirmedRail || i.assetCode,
        principalAmount: principal,
        status: i.status,
        lockDays: i.plan.lockDays,
        claimIntervalHours: i.plan.claimIntervalHours,
        accruedProfit,
        claimReady: i.status === "ACTIVE" && elapsedMs >= intervalMs,
        nextClaimAt:
          i.status === "ACTIVE"
            ? new Date(startedMs + (cycles + 1) * intervalMs).toISOString()
            : null,
        isUnlocked,
        startedAt: i.startedAt?.toISOString() ?? null,
        unlockAt: i.unlockAt?.toISOString() ?? null,
        createdAt: i.createdAt.toISOString(),
      };
    });

    const totalAccruedAll = enrichedInvestments.reduce((s, i) => s + i.accruedProfit, 0);
    const waitingToClaim = Math.max(0, Number((totalAccruedAll - totalRewardsClaimed).toFixed(2)));
    const readyToClaimCount =
      waitingToClaim > 0 ? enrichedInvestments.filter((i) => i.claimReady).length : 0;
    const lockedCount = enrichedInvestments.filter((i) => i.status === "ACTIVE" && !i.isUnlocked).length;
    const unlockedCount = enrichedInvestments.filter((i) => i.status === "ACTIVE" && i.isUnlocked).length;
    const activeLocked = enrichedInvestments.filter((i) => i.status === "ACTIVE" && !i.isUnlocked && i.unlockAt);
    const earliestUnlockAt =
      activeLocked.sort(
        (a, b) => new Date(a.unlockAt!).getTime() - new Date(b.unlockAt!).getTime()
      )[0]?.unlockAt ?? null;
    const checklist = {
      funded: activePrincipal > 0 || confirmedDeps.length > 0,
      claimed: totalRewardsClaimed > 0,
      twoFactor: userMeta?.twoFactorEnabled ?? false,
    };

    let adminData = null;
    if (user.role === "ADMIN") {
      const [allUsers, pendingDeposits, pendingWithdrawals] = await Promise.all([
        prisma.user.findMany({
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
            status: true,
            referralCode: true,
            createdAt: true,
            investments: { select: { principalAmount: true, status: true } },
            deposits: { select: { amount: true, status: true } },
          },
        }),
        prisma.deposit.findMany({
          where: { status: { in: ["PENDING", "CONFIRMING"] } },
          include: { user: { select: { id: true, fullName: true, email: true } } },
          orderBy: { createdAt: "asc" },
        }),
        prisma.withdrawal.findMany({
          where: { status: { in: ["REQUESTED", "UNDER_REVIEW", "APPROVED", "PROCESSING"] } },
          include: { user: { select: { id: true, fullName: true, email: true } } },
          orderBy: { requestedAt: "asc" },
        }),
      ]);

      const summary = {
        totalUsers: allUsers.length,
        activeUsers: allUsers.filter((u) => u.status === "ACTIVE").length,
        totalConfirmedDepositsUsd: Number(
          allUsers.reduce(
            (sum, u) =>
              sum +
              u.deposits
                .filter((d) => d.status === "CONFIRMED")
                .reduce((s, d) => s + toNumber(d.amount), 0),
            0
          ).toFixed(2)
        ),
        totalActivePrincipalUsd: Number(
          allUsers.reduce(
            (sum, u) =>
              sum +
              u.investments
                .filter((i) => i.status === "ACTIVE")
                .reduce((s, i) => s + toNumber(i.principalAmount), 0),
            0
          ).toFixed(2)
        ),
        pendingDepositsCount: pendingDeposits.length,
        pendingDepositsUsd: Number(
          pendingDeposits.reduce((s, d) => s + toNumber(d.amount), 0).toFixed(2)
        ),
        pendingWithdrawalsCount: pendingWithdrawals.length,
        pendingWithdrawalsUsd: Number(
          pendingWithdrawals.reduce((s, w) => s + toNumber(w.amount), 0).toFixed(2)
        ),
      };

      adminData = {
        summary,
        users: allUsers.map((u) => ({
          id: u.id,
          fullName: u.fullName || u.email.split("@")[0],
          email: u.email,
          role: u.role,
          status: u.status,
          referralCode: u.referralCode,
          createdAt: u.createdAt.toISOString(),
          activePrincipal: u.investments
            .filter((i) => i.status === "ACTIVE")
            .reduce((s, i) => s + toNumber(i.principalAmount), 0),
          confirmedDeposits: u.deposits
            .filter((d) => d.status === "CONFIRMED")
            .reduce((s, d) => s + toNumber(d.amount), 0),
        })),
        pendingDeposits: pendingDeposits.map((d) => ({
          id: d.id,
          userId: d.user.id,
          userName: d.user.fullName || d.user.email,
          userEmail: d.user.email,
          amount: toNumber(d.amount),
          paymentMethod: d.paymentMethod,
          network: d.network,
          status: d.status,
          externalReference: d.externalReference,
          transactionHash: d.transactionHash,
          createdAt: d.createdAt.toISOString(),
        })),
        pendingWithdrawals: pendingWithdrawals.map((w) => ({
          id: w.id,
          userId: w.user.id,
          userName: w.user.fullName || w.user.email,
          userEmail: w.user.email,
          amount: toNumber(w.amount),
          paymentMethod: w.paymentMethod,
          network: w.network,
          destination: w.destination,
          status: w.status,
          requestedAt: w.requestedAt.toISOString(),
        })),
      };
    }

    return NextResponse.json({
      user,
      referralCode,
      twoFactorEnabled: userMeta?.twoFactorEnabled ?? false,
      backupCodesCount: userMeta?.backupCodes?.length ?? 0,
      availableBalance,
      activePrincipal,
      totalRewardsClaimed,
      pendingDepositsTotal,
      waitingToClaim,
      readyToClaimCount,
      lockedCount,
      unlockedCount,
      earliestUnlockAt,
      capitalByRail,
      checklist,
      dailyRate: DEFAULT_DAILY_RATE,
      receivingAddresses: RECEIVING_ADDRESSES,
      referralRates: REFERRAL_RATES,
      affiliateStats: {
        totalEarned: Number(totalAffiliateEarned.toFixed(2)),
        tier1Count: tier1Users.length,
        tier2Count: tier2Users.length,
        tier3Count: tier3Users.length,
        totalMembers: affiliates.length,
      },
      affiliates,
      commissions: commissions.map((c) => ({
        id: c.id,
        tier: c.tier,
        sourceType: c.sourceType,
        sourceName: c.sourceUser.fullName || maskEmail(c.sourceUser.email),
        baseAmount: toNumber(c.baseAmount),
        commissionAmount: toNumber(c.commissionAmount),
        rate: toNumber(c.rate),
        reference: c.reference,
        createdAt: c.createdAt.toISOString(),
      })),
      whitelistedAddresses: whitelistedAddresses.map((w) => ({
        id: w.id,
        label: w.label,
        network: w.network,
        address: w.address,
        createdAt: w.createdAt.toISOString(),
      })),
      auditLogs: auditLogs.map((a) => ({
        id: a.id,
        category: a.category,
        event: a.event,
        detail: a.detail,
        createdAt: a.createdAt.toISOString(),
      })),
      defaultPlan: {
        id: defaultPlan.id,
        name: defaultPlan.name,
        lockDays: defaultPlan.lockDays,
        claimIntervalHours: defaultPlan.claimIntervalHours,
      },
      investments: enrichedInvestments,
      deposits: deposits.map((d) => ({
        id: d.id,
        assetCode: d.assetCode,
        amount: toNumber(d.amount),
        paymentMethod: d.paymentMethod,
        status: d.status,
        network: d.network,
        transactionHash: d.transactionHash,
        receivingAddress: d.receivingAddress,
        externalReference: d.externalReference,
        confirmedAt: d.confirmedAt?.toISOString() ?? null,
        createdAt: d.createdAt.toISOString(),
      })),
      withdrawals: withdrawals.map((w) => ({
        id: w.id,
        assetCode: w.assetCode,
        amount: toNumber(w.amount),
        paymentMethod: w.paymentMethod,
        network: w.network,
        destination: w.destination,
        status: w.status,
        adminNote: w.adminNote,
        requestedAt: w.requestedAt.toISOString(),
        processedAt: w.processedAt?.toISOString() ?? null,
      })),
      transactions: ledgerTransactions.map((t) => ({
        id: t.id,
        type: t.type,
        reference: t.reference,
        description: t.description,
        createdAt: t.createdAt.toISOString(),
        amount: t.entries.reduce((s, e) => s + toNumber(e.amount), 0),
        direction: t.entries[0]?.direction ?? "CREDIT",
        assetCode: t.entries[0]?.assetCode ?? "USDT",
      })),
      adminData,
    });
  } catch (error) {
    console.error("Vault state error:", error);
    return NextResponse.json({ error: "Failed to load vault state." }, { status: 500 });
  }
}