import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/src/lib/auth";
import { prisma } from "@/src/lib/prisma";
import { logAudit } from "@/src/lib/audit";

const AddSchema = z.object({
  label: z.string().trim().min(2).max(60),
  network: z.enum(["TRC20", "ERC20", "BEP20", "ARB", "POLYGON", "SOL"]),
  address: z.string().trim().min(12).max(160),
});

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const parsed = AddSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Provide a valid label, network, and wallet address." }, { status: 400 });
    }
    const created = await prisma.whitelistedAddress.create({
      data: {
        userId: user.id,
        label: parsed.data.label,
        network: parsed.data.network,
        address: parsed.data.address,
      },
    });
    await logAudit(
      user.id,
      "security",
      "whitelist_added",
      `Whitelisted ${created.network} address "${created.label}".`
    );
    return NextResponse.json({ message: "Address whitelisted.", address: created }, { status: 201 });
  } catch (error) {
    console.error("Whitelist add error:", error);
    return NextResponse.json({ error: "Could not add address." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const id = new URL(request.url).searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing address id." }, { status: 400 });

    const existing = await prisma.whitelistedAddress.findFirst({
      where: { id, userId: user.id },
    });
    if (!existing) return NextResponse.json({ error: "Address not found." }, { status: 404 });

    await prisma.whitelistedAddress.delete({ where: { id: existing.id } });
    await logAudit(
      user.id,
      "security",
      "whitelist_removed",
      `Removed ${existing.network} address "${existing.label}".`
    );
    return NextResponse.json({ message: "Whitelisted address removed." });
  } catch (error) {
    console.error("Whitelist delete error:", error);
    return NextResponse.json({ error: "Could not remove address." }, { status: 500 });
  }
}