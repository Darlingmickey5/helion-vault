import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "../../src/lib/prisma";

async function InvestmentPlans() {
  await connection();

  const plans = await prisma.investmentPlan.findMany({
    where: { isActive: true },
    orderBy: { createdAt: "desc" },
  });

  if (plans.length === 0) {
    return <p>No active investment plans.</p>;
  }

  return (
    <div>
      {plans.map((plan) => (
        <article key={plan.id}>
          <h2>{plan.name}</h2>
          <p>{plan.description}</p>
          <p>Principal lock: {plan.lockDays} days</p>
          <p>Claim interval: {plan.claimIntervalHours} hours</p>
          <p>Available plan</p>
        </article>
      ))}
    </div>
  );
}

export default function PlansPage() {
  return (
    <main className="auth-container">
      <section className="auth-card">
        <h1>Investment Vaults</h1>

        <Suspense fallback={<p>Loading investment plans...</p>}>
          <InvestmentPlans />
        </Suspense>

        <p>
          <Link href="/dashboard">Investor Dashboard</Link>
        </p>

        <p>
          <Link href="/">Back to home</Link>
        </p>
      </section>
    </main>
  );
}