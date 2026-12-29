"use client";

import React, { useState } from "react";
import Link from "next/link";

const SPECS = [
  { k: "Daily yield", v: "1.50% every 24 hours", d: "Accrues continuously and becomes claimable once per day." },
  { k: "Initial lockup", v: "7 calendar days", d: "Applies to initial principal only. Withdraw anytime after day 7." },
  { k: "Claims & withdrawals", v: "24h claim · $25 minimum", d: "Claimed rewards move straight into your liquid available balance." },
  { k: "Accepted payment rails", v: "6 USDT chains + Bank + Card", d: "TRC20, ERC20, BEP20, ARB, POLYGON, SOL, wire transfer, or card." },
  { k: "How yield is generated", v: "6 revenue streams", d: "Funding carry, spreads, maker rebates, LP fees, staking, OTC lending." },
  { k: "Reserve backing", v: "104.8% overcollateralized", d: "Verify a SHA-256 Merkle inclusion hash right in your browser." },
  { k: "Custody & protection", v: "MPC 3-of-5 + TOTP 2FA", d: "Trade-only exchange APIs (withdrawals denied) and wallet whitelists." },
  { k: "Affiliate rewards", v: "3 tiers (5% / 2% / 1%)", d: "Earn on both deposits and ongoing daily yield (8% / 4% / 2%) from referrals." },
];

const GLOSSARY = [
  { term: "Daily Yield (1.50% / 24h)", def: "Every 24 hours your active vault deposit earns a daily payout. Claim it into your liquid balance once each 24h cycle completes." },
  { term: "7-Day Principal Lockup", def: "Your initial deposit stays committed for 7 days so automated hedging strategies have stable margin. Withdraw anytime after day 7." },
  { term: "Claim vs. Withdraw", def: "Claiming moves earned daily profit into your Available Balance. Withdrawing sends your Available Balance out to your wallet or bank." },
  { term: "Delta-Neutral Bot Engine", def: "Pairs equal LONG and SHORT positions to collect funding fees, maker rebates, and spread edges instead of directional bets." },
  { term: "Proof of Reserves (SHA-256)", def: "A local browser hash check illustrating how a vault leaf binds to a reserve Merkle root without exposing emails or keys." },
  { term: "TOTP 2FA & Whitelisting", def: "Authenticator 2FA enforces a rotating 6-digit RFC 6238 code on sensitive actions; whitelisting pre-approves payout wallets." },
];

export function PlatformSpecSheet({ es = false }: { es?: boolean }) {
  const [tab, setTab] = useState<"specs" | "glossary">("specs");

  return (
    <section id="overview" className="py-14 border-t border-[#1C2632] space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="font-mono text-xs text-[#00E599]">overview.everything_at_a_glance</div>
          <h2 className="text-2xl font-semibold text-slate-100">
            {es ? "Especificaciones y Términos" : "Platform Specifications & Terms"}
          </h2>
          <p className="text-sm text-slate-400">
            {es
              ? "Tasas exactas, bloqueos, límites de retiro, redes soportadas, custodia y fuentes de rendimiento."
              : "Exact yield rates, lockup schedules, withdrawal limits, supported rails, custody controls, and revenue sources."}
          </p>
        </div>

        <div className="inline-flex rounded border border-[#1C2632] bg-[#0B0F15] p-0.5 font-mono text-xs self-start">
          <button type="button" onClick={() => setTab("specs")} className={`px-3.5 py-1.5 rounded ${tab === "specs" ? "bg-[#00E599] text-[#05070A] font-semibold" : "text-slate-400 hover:text-slate-100"}`}>
            {es ? "Especificaciones" : "Specifications"}
          </button>
          <button type="button" onClick={() => setTab("glossary")} className={`px-3.5 py-1.5 rounded ${tab === "glossary" ? "bg-[#00E599] text-[#05070A] font-semibold" : "text-slate-400 hover:text-slate-100"}`}>
            {es ? "Glosario y FAQ" : "FAQ & Glossary"}
          </button>
        </div>
      </div>

      {tab === "specs" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-[#1C2632] rounded-lg bg-[#0B0F15] overflow-hidden">
          {SPECS.map((s) => (
            <div key={s.k} className="p-5 border-b border-r border-[#1C2632] space-y-1.5">
              <div className="font-mono text-[11px] text-slate-500">{s.k}</div>
              <div className="font-mono text-sm font-semibold text-[#00E599]">{s.v}</div>
              <p className="text-xs text-slate-400 leading-relaxed">{s.d}</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {GLOSSARY.map((g) => (
            <div key={g.term} className="rounded-lg border border-[#1C2632] bg-[#0B0F15] p-5 space-y-1.5">
              <div className="font-mono text-xs font-semibold text-[#00E599]">{g.term}</div>
              <p className="text-xs text-slate-400 leading-relaxed">{g.def}</p>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-lg border border-[#1C2632] bg-[#070B10] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-xs text-slate-400">
          {es ? "¿Listo para verlo en vivo? Abre tu cuenta (saldo inicial $0.00) o inicia sesión." : "Ready to see it live? Open your account or jump straight into your dashboard."}
        </p>
        <div className="flex gap-2 shrink-0">
          <Link href="/login" className="px-4 py-2 rounded border border-[#243242] bg-[#0B0F15] font-mono text-xs text-slate-200 hover:border-[#00E599]/50">
            {es ? "Abrir Panel" : "Open Dashboard"}
          </Link>
          <Link href="/register" className="px-4 py-2 rounded bg-[#00E599] text-[#05070A] font-mono text-xs font-semibold hover:bg-[#33ECB0]">
            {es ? "Crear Cuenta" : "Create Account"}
          </Link>
        </div>
      </div>
    </section>
  );
}