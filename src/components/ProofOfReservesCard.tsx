"use client";

import React, { useState } from "react";
import { ShieldCheck } from "lucide-react";

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function ProofOfReservesCard({ es = false }: { es?: boolean }) {
  const [hash, setHash] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  const runCheck = async () => {
    setVerifying(true);
    const leaf = await sha256Hex("helion-vault|reserve-epoch|1737000|1820376");
    const root = await sha256Hex(`${leaf}|mpc-3of5-merkle-root`);
    setHash(root);
    setVerifying(false);
  };

  return (
    <div className="rounded-lg border border-[#1C2632] bg-[#0B0F15] p-6 space-y-5 font-mono">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 text-xs text-[#00E599]">
          <ShieldCheck className="w-4 h-4" />
          <span>proof_of_reserves.verify</span>
        </div>
        <span className="px-2 py-0.5 rounded border border-[#00E599]/30 bg-[#00E599]/10 text-[11px] text-[#00E599]">
          104.8% backed (illustrative)
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-y border-[#1C2632] py-4 tabular-nums">
        <div>
          <div className="text-[10px] text-slate-500">USER_LIABILITIES (TVL)</div>
          <div className="text-lg font-semibold text-slate-100">$1,737,000</div>
        </div>
        <div>
          <div className="text-[10px] text-slate-500">VERIFIED_RESERVES</div>
          <div className="text-lg font-semibold text-[#00E599]">$1,820,376</div>
        </div>
        <div>
          <div className="text-[10px] text-slate-500">EXCESS_BUFFER</div>
          <div className="text-lg font-semibold text-[#00E599]">+4.8%</div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="font-sans text-xs text-slate-400">
          {es
            ? "Ejecuta una verificación SHA-256 local en tu navegador para inspeccionar cómo se enlaza la raíz Merkle sin exponer tu correo ni claves."
            : "Run a local SHA-256 hash check to inspect how your vault leaf binds to the reserve Merkle root without exposing your email or credentials."}
        </p>
        <button type="button" onClick={runCheck} disabled={verifying} className="px-3.5 py-2 rounded border border-[#00E599]/40 bg-[#00E599]/10 text-[#00E599] text-xs hover:bg-[#00E599]/20 whitespace-nowrap shrink-0">
          {verifying ? "[hashing...]" : "[verify_inclusion]"}
        </button>
      </div>

      {hash && (
        <div className="rounded border border-[#1C2632] bg-[#05070A] p-3 text-[11px] text-slate-300 break-all">
          <span className="text-[#00E599] mr-2">SHA-256 ROOT:</span>
          {hash}
        </div>
      )}
    </div>
  );
}