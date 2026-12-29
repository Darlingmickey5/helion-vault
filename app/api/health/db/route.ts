import { prisma } from "../../../../src/lib/prisma";
import { NextResponse } from "next/server";

function getSafeDbMeta() {
  try {
    const raw = (process.env.DATABASE_URL ?? "")
      .trim()
      .replace(/^["']+|["']+$/g, "");
    const u = new URL(raw);
    return {
      host: u.hostname,
      port: u.port || "5432",
      db: u.pathname,
      params: Array.from(u.searchParams.keys()),
      hadQuotes: /^["']|["']$/.test((process.env.DATABASE_URL ?? "").trim()),
    };
  } catch {
    return { parseError: true, length: (process.env.DATABASE_URL ?? "").length };
  }
}

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      platform: "Helion Vault",
      database: "connected",
      status: "healthy",
    });
  } catch (error) {
    const err = error as {
      code?: string;
      message?: string;
      meta?: { driverAdapterError?: { cause?: unknown; message?: string } };
    };
    console.error("Database health check failed:", {
      code: err?.code,
      message: err?.message,
      cause: err?.meta?.driverAdapterError?.cause,
      target: getSafeDbMeta(),
    });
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