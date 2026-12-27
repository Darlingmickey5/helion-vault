/*
  Warnings:

  - A unique constraint covering the columns `[investmentId,periodStart]` on the table `RewardAccrual` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Withdrawal" ADD COLUMN     "investmentId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "RewardAccrual_investmentId_periodStart_key" ON "RewardAccrual"("investmentId", "periodStart");

-- CreateIndex
CREATE INDEX "Withdrawal_investmentId_idx" ON "Withdrawal"("investmentId");

-- AddForeignKey
ALTER TABLE "Withdrawal" ADD CONSTRAINT "Withdrawal_investmentId_fkey" FOREIGN KEY ("investmentId") REFERENCES "Investment"("id") ON DELETE SET NULL ON UPDATE CASCADE;
