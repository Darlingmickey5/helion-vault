import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

async function main() {
  const { prisma } = await import("../src/lib/prisma");

  const plan = await prisma.investmentPlan.upsert({
    where: { slug: "seven-day-vault" },
    update: { lockDays: 7, claimIntervalHours: 24 },
    create: {
      name: "7-Day Investment Vault",
      slug: "seven-day-vault",
      description:
        "A vault with a seven-day principal lock and a 24-hour reward claim interval.",
      lockDays: 7,
      claimIntervalHours: 24,
      isActive: true,
    },
  });

  console.log("Investment plan saved:", plan);
  await prisma.$disconnect();
}

main().catch((error) => {
  console.error("Plan setup failed:", error);
  process.exitCode = 1;
});