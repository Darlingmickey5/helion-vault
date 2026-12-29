"use client";

import React, { useState } from "react";

const ROWS = [
  {
    id: "bots",
    actor: "bot.exec_nodes",
    sub: "Trading engines",
    trade: "TRADE ONLY",
    withdraw: "DENIED",
    whitelist: "DENIED",
    cold: "DENIED",
    detail: "Exchange sub-account API keys strip withdrawal and transfer permissions at the venue layer. A compromised engine can only place or cancel hedged orders inside its assigned margin cap.",
  },
  {
    id: "gateway",
    actor: "api.edge_gateway",
    sub: "Web & routing layer",
    trade: "DENIED",
    withdraw: "DENIED",
    whitelist: "DENIED",
    cold: "DENIED",
    detail: "Public API routes validate sessions and write idempotent ledger requests only. The gateway holds zero signing shards or cold-wallet private keys.",
  },
  {
    id: "session",
    actor: "user.auth_session",
    sub: "HTTP-only JWT token",
    trade: "DENIED",
    withdraw: "2FA + LOCK",
    whitelist: "2FA + LOCK",
    cold: "DENIED",
    detail: "User sessions authenticate strictly via HTTP-only cookies and bcrypt cost-12 credentials. Sensitive actions trigger RFC 6238 TOTP 2FA verification.",
  },
  {
    id: "mpc",
    actor: "custody.mpc_quorum",
    sub: "5 isolated key shards",
    trade: "DENIED",
    withdraw: "QUORUM 3/5",
    whitelist: "QUORUM 3/5",
    cold: "QUORUM 3/5",
    detail: "Cold reserve settlements require 3-of-5 independent quorum approvals across isolated enclaves — preventing unilateral movement of funds.",
  },
];

export function SecurityMatrix() {
  const [selected, setSelected] = useState(ROWS[0].id);
  const active = ROWS.find((r) => r.id === selected) ?? ROWS[0];

  const badge = (val: string) =>
    val === "DENIED"
      ? "text-rose-400"
      : val === "TRADE ONLY"
        ? "text-sky-400"
        : "text-[#00E599]";

  return (
    <div className="rounded-lg border border-[#1C2632] bg-[#0B0F15] overflow-hidden font-mono text-xs">
      <div className="px-5 py-3 border-b border-[#1C2632] bg-[#070B10] flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="text-[#00E599]">policy.matrix · Zero-trust permission boundaries (click any row to inspect)</span>
        <span className="text-slate-500">Cold MPC: 82% · Hot cap: 18%</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="text-[10px] text-slate-500 border-b border-[#1C2632] bg-[#06090E]">
            <tr>
              <th className="py-2.5 px-5">SUBSYSTEM</th>
              <th className="py-2.5 px-4">EXECUTE TRADES</th>
              <th className="py-2.5 px-4">WITHDRAW FUNDS</th>
              <th className="py-2.5 px-4">EDIT WHITELIST</th>
              <th className="py-2.5 px-4">COLD RESERVE</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1C2632]">
            {ROWS.map((r) => (
              <tr
                key={r.id}
                onClick={() => setSelected(r.id)}
                className={`cursor-pointer transition-colors ${selected === r.id ? "bg-[#101823]" : "hover:bg-[#0D131C]"}`}
              >
                <td className="py-3 px-5">
                  <div className="text-slate-100 font-semibold">{r.actor}</div>
                  <div className="text-[10px] text-slate-500 font-sans">{r.sub}</div>
                </td>
                <td className={`py-3 px-4 ${badge(r.trade)}`}>{r.trade}</td>
                <td className={`py-3 px-4 ${badge(r.withdraw)}`}>{r.withdraw}</td>
                <td className={`py-3 px-4 ${badge(r.whitelist)}`}>{r.whitelist}</td>
                <td className={`py-3 px-4 ${badge(r.cold)}`}>{r.cold}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="px-5 py-4 border-t border-[#1C2632] bg-[#05070A] text-xs font-sans text-slate-300 leading-relaxed">
        <span className="font-mono text-[#00E599] mr-2">{active.actor} &gt;</span>
        {active.detail}
      </div>
    </div>
  );
}