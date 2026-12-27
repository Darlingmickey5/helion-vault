import { prisma } from "../../../../src/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;

    return NextResponse.json({
      platform: "Helion Vault",
      database: "connected",
      status: "healthy",
    });
  } catch (error) {
    console.error("Database health check failed:", error);

    return NextResponse.json(
      {
        platform: "Helion Vault",
        database: "unavailable",
        status: "error",
      },
      { status: 503 }
    );
  }
}