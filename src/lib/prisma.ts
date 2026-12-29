import { PrismaClient } from "../generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function sanitizeDatabaseUrl(input: string | undefined): string {
  const cleaned = (input ?? "")
    .trim()
    .replace(/^DATABASE_URL=/i, "")
    .trim()
    .replace(/^["']+|["']+$/g, "")
    .trim();

  if (!cleaned) {
    throw new Error("DATABASE_URL is not configured");
  }

  let parsed: URL;
  try {
    parsed = new URL(cleaned);
  } catch {
    throw new Error("DATABASE_URL is not a valid URL");
  }

  // Neon pooler + @prisma/adapter-pg on serverless Linux can fail channel binding
  parsed.searchParams.delete("channel_binding");
  if (!parsed.searchParams.get("sslmode")) {
    parsed.searchParams.set("sslmode", "require");
  }

  return parsed.toString();
}

function createPrismaClient() {
  const connectionString = sanitizeDatabaseUrl(process.env.DATABASE_URL);
  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}