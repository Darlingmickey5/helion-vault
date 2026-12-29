import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/src/lib/auth";
import { prisma } from "@/src/lib/prisma";

const StatusSchema = z.object({
  status: z.enum(["PENDING", "ACTIVE", "SUSPENDED"]),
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
    const parsed = StatusSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }

    if (id === user.id && parsed.data.status === "SUSPENDED") {
      return NextResponse.json({ error: "You cannot suspend your own admin account." }, { status: 400 });
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { status: parsed.data.status },
      select: { id: true, email: true, status: true },
    });

    return NextResponse.json({
      message: `Updated ${updated.email} to ${updated.status}.`,
      user: updated,
    });
  } catch (error) {
    console.error("Admin status update error:", error);
    return NextResponse.json({ error: "Failed to update user status." }, { status: 500 });
  }
}