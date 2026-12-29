import { NextRequest, NextResponse } from "next/server";
import * as bcrypt from "bcryptjs";
import { prisma } from "@/src/lib/prisma";
import { createSession } from "@/src/lib/auth";
import { generateReferralCode } from "@/src/lib/referrals";
import { logAudit } from "@/src/lib/audit";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const fullName = String(body.fullName ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const referralInput = String(body.referralCode ?? "").trim().toUpperCase();

    if (!fullName || fullName.length > 120) {
      return NextResponse.json({ error: "Enter a valid full name." }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    }
    if (password.length < 12 || password.length > 128) {
      return NextResponse.json({ error: "Password must be between 12 and 128 characters." }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }

    let sponsorId: string | null = null;
    if (referralInput) {
      const sponsor = await prisma.user.findUnique({
        where: { referralCode: referralInput },
        select: { id: true },
      });
      if (sponsor) sponsorId = sponsor.id;
    }

    let myCode = generateReferralCode();
    while (await prisma.user.findUnique({ where: { referralCode: myCode } })) {
      myCode = generateReferralCode();
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        fullName,
        email,
        passwordHash,
        role: "INVESTOR",
        status: "PENDING",
        referralCode: myCode,
        referredById: sponsorId,
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        referralCode: true,
      },
    });

    await logAudit(
      user.id,
      "auth",
      "account_created",
      sponsorId ? `Registered with referral code ${referralInput}.` : "Registered directly."
    );

    await createSession(user);

    return NextResponse.json(
      {
        message: "Account created. Your balance starts at $0.00.",
        user,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Registration error:", error);
    return NextResponse.json({ error: "Unable to create account." }, { status: 500 });
  }
}