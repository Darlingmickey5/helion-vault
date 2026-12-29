import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/src/lib/auth";
import { prisma } from "@/src/lib/prisma";
import {
  buildOtpAuthUri,
  generateBackupCodes,
  generateBase32Secret,
  verifyTotpCode,
} from "@/src/lib/totp";
import { logAudit } from "@/src/lib/audit";

const TwoFactorSchema = z.object({
  action: z.enum(["setup", "enable", "disable"]),
  code: z.string().trim().max(24).optional(),
});

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const parsed = TwoFactorSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid 2FA request." }, { status: 400 });
    }

    const { action, code } = parsed.data;
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { email: true, twoFactorEnabled: true, totpSecret: true, backupCodes: true },
    });
    if (!dbUser) return NextResponse.json({ error: "User not found." }, { status: 404 });

    if (action === "setup") {
      if (dbUser.twoFactorEnabled) {
        return NextResponse.json({ error: "2FA is already enabled." }, { status: 400 });
      }
      const secret = generateBase32Secret(20);
      await prisma.user.update({
        where: { id: user.id },
        data: { totpSecret: secret, twoFactorEnabled: false },
      });
      return NextResponse.json({
        secret,
        otpauthUri: buildOtpAuthUri(dbUser.email, secret, "Helion Vault"),
      });
    }

    if (action === "enable") {
      if (!dbUser.totpSecret) {
        return NextResponse.json({ error: "Start 2FA setup first." }, { status: 400 });
      }
      const valid = await verifyTotpCode(dbUser.totpSecret, code || "");
      if (!valid) {
        return NextResponse.json({ error: "Invalid 6-digit authenticator code." }, { status: 400 });
      }
      const backupCodes = generateBackupCodes(8);
      await prisma.user.update({
        where: { id: user.id },
        data: { twoFactorEnabled: true, backupCodes },
      });
      await logAudit(user.id, "security", "2fa_enabled", "Enabled TOTP two-factor authentication.");
      return NextResponse.json({
        message: "Two-factor authentication enabled.",
        backupCodes,
      });
    }

    // action === "disable"
    if (!dbUser.twoFactorEnabled || !dbUser.totpSecret) {
      return NextResponse.json({ error: "2FA is not enabled." }, { status: 400 });
    }
    const cleanCode = (code || "").trim().toUpperCase();
    const isTotpValid = await verifyTotpCode(dbUser.totpSecret, cleanCode);
    const isBackupValid = dbUser.backupCodes.includes(cleanCode);
    if (!isTotpValid && !isBackupValid) {
      return NextResponse.json({ error: "Enter a valid 6-digit TOTP or backup code." }, { status: 400 });
    }
    await prisma.user.update({
      where: { id: user.id },
      data: { twoFactorEnabled: false, totpSecret: null, backupCodes: [] },
    });
    await logAudit(user.id, "security", "2fa_disabled", "Disabled TOTP two-factor authentication.");
    return NextResponse.json({ message: "Two-factor authentication disabled." });
  } catch (error) {
    console.error("2FA route error:", error);
    return NextResponse.json({ error: "Unable to process 2FA request." }, { status: 500 });
  }
}