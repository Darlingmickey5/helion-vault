import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/src/lib/auth";
import { prisma } from "@/src/lib/prisma";
import { DEFAULT_ASSET, makeRef, RECEIVING_ADDRESSES, toNumber } from "@/src/lib/vault";

const DepositSchema = z.object({
  amount: z.coerce.number().finite().positive().min(10).max(5_000_000),
  paymentMethod: z.enum(["CRYPTO", "BANK_TRANSFER", "CARD"]),
  network: z.string().trim().max(32).optional(),
  transactionHash: z.string().trim().max(160).optional(),
  senderAddress: z.string().trim().max(160).optional(),
});

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const parsed = DepositSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Enter a valid deposit amount ($10 min) and payment method." },
        { status: 400 }
      );
    }

    const { amount, paymentMethod, network, transactionHash, senderAddress } = parsed.data;
    const resolvedNetwork =
      paymentMethod === "CRYPTO" ? (network && RECEIVING_ADDRESSES[network] ? network : "TRC20") : paymentMethod;
    const receivingAddress =
      paymentMethod === "CRYPTO" ? RECEIVING_ADDRESSES[resolvedNetwork] : null;
    const externalReference = makeRef(paymentMethod === "CRYPTO" ? "DEP" : paymentMethod === "CARD" ? "CRD" : "BNK");

    const deposit = await prisma.deposit.create({
      data: {
        userId: user.id,
        assetCode: DEFAULT_ASSET,
        amount: amount.toFixed(6),
        paymentMethod,
        status: "PENDING",
        network: resolvedNetwork,
        transactionHash: transactionHash || null,
        senderAddress: senderAddress || null,
        receivingAddress,
        externalReference,
      },
    });

    return NextResponse.json(
      {
        message: "Deposit request created and awaiting confirmation.",
        deposit: {
          id: deposit.id,
          amount: toNumber(deposit.amount),
          paymentMethod: deposit.paymentMethod,
          network: deposit.network,
          status: deposit.status,
          receivingAddress: deposit.receivingAddress,
          externalReference: deposit.externalReference,
          createdAt: deposit.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Deposit create error:", error);
    return NextResponse.json({ error: "Could not submit deposit request." }, { status: 500 });
  }
}