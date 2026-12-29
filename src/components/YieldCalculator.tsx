"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

const PRESETS = [500, 2500, 5000, 10000, 25000, 50000];
const HORIZONS = [7, 14, 30, 90] as const;

export function YieldCalculator({ dailyRatePct = 1.5, es = false }: { dailyRatePct?: number; es?: boolean }) {
  const [amount, setAmount] = useState(5000);
  const [days, setDays] = useState<(typeof HORIZONS)[number]>(30);
  const [mode, setMode] = useState<"claim" | "compound">("claim");

  const r = dailyRatePct / 100;
  const daily = amount * r;
  const day7Profit = mode === "compound" ? amount * Math.pow(1 + r, 7) - amount : daily * 7;
  const totalProfit = mode === "compound" ? amount * Math.pow(1 + r, days) - amount : daily * days;
  const effReturnPct = amount > 0 ? (totalProfit / amount) * 100 : 0;

  return (
    <div className="rounded-lg border border-[#1C2632] bg-[#0B0F15] p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-7 space-y-5">
        <div className="flex items-center justify-between font-mono text-xs">
          <span className="text-[#00E599]">&gt;_ calc.yield_estimator</span>
          <span className="text-slate-400">{dailyRatePct.toFixed(2)}% / 24h</span>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-300">{es ? "¿Cuánto deseas depositar?" : "How much do you want to deposit?"}</span>
            <span className="font-mono text-xl font-semibold text-slate-50 tabular-nums">${amount.toLocaleString()}</span>
          </div>
          <input type="range" min={100} max={50000} step={100} value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="w-full" />
          <div className="flex flex-wrap gap-1.5 pt-1">
            {PRESETS.map((p) => (
              <button key={p} type="button" onClick={() => setAmount(p)} className={`px-2.5 py-1 rounded font-mono text-[11px] border ${amount === p ? "border-[#00E599] bg-[#00E599]/10 text-[#00E599]" : "border-[#1C2632] bg-[#05070A] text-slate-400 hover:text-slate-100"}`}>
                ${p.toLocaleString()}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div className="space-y-2">
            <div className="font-mono text-[11px] text-slate-500">{es ? "Horizonte" : "Time horizon"}</div>
            <div className="flex gap-1.5">
              {HORIZONS.map((h) => (
                <button key={h} type="button" onClick={() => setDays(h)} className={`flex-1 py-1.5 rounded font-mono text-xs border ${days === h ? "border-[#00E599] bg-[#00E599]/10 text-[#00E599]" : "border-[#1C2632] bg-[#05070A] text-slate-400"}`}>{h}d</button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <div className="font-mono text-[11px] text-slate-500">{es ? "Manejo de recompensas" : "Reward handling"}</div>
            <div className="flex gap-1.5">
              <button type="button" onClick={() => setMode("claim")} className={`flex-1 py-1.5 rounded font-mono text-xs border ${mode === "claim" ? "border-[#00E599] bg-[#00E599]/10 text-[#00E599]" : "border-[#1C2632] bg-[#05070A] text-slate-400"}`}>{es ? "Reclamar diario" : "Claim daily"}</button>
              <button type="button" onClick={() => setMode("compound")} className={`flex-1 py-1.5 rounded font-mono text-xs border ${mode === "compound" ? "border-[#00E599] bg-[#00E599]/10 text-[#00E599]" : "border-[#1C2632] bg-[#05070A] text-slate-400"}`}>{es ? "Compuesto" : "Compound"}</button>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-500 leading-relaxed">
          {es
            ? "Tu principal permanece bloqueado 7 días para dar margen estable a los bots. Después del día 7 puedes retirar en cualquier momento mientras sigues reclamando cada 24 horas."
            : "Your principal stays locked for 7 days so the hedging bots have stable margin. After day 7 you can withdraw principal anytime while continuing to claim rewards every 24 hours."}
        </p>
      </div>

      <div className="lg:col-span-5 rounded-lg border border-[#1C2632] bg-[#05070A] p-6 space-y-4 font-mono">
        <div>
          <div className="text-[10px] text-slate-500 uppercase">{es ? "RECLAMABLE CADA 24 HORAS" : "CLAIMABLE EVERY 24 HOURS"}</div>
          <div className="text-2xl font-semibold text-[#00E599] tabular-nums">+${daily.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        </div>
        <div className="space-y-2.5 pt-3 border-t border-[#1C2632] text-xs tabular-nums">
          <div className="flex justify-between"><span className="text-slate-400">{es ? "Al desbloquear (7d)" : "After 7d principal unlock"}</span><span className="text-slate-100">+${day7Profit.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
          <div className="flex justify-between"><span className="text-slate-400">{es ? `Ganancia est. (${days}d)` : `Estimated profit (${days}d)`}</span><span className="text-[#00E599]">+${totalProfit.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
          <div className="flex justify-between"><span className="text-slate-400">{es ? "Retorno efectivo" : "Effective return"}</span><span className="text-slate-100">+{effReturnPct.toFixed(1)}%</span></div>
          <div className="flex justify-between pt-2.5 border-t border-[#1C2632] text-sm font-semibold"><span className="text-slate-200">{es ? `Valor total (${days}d)` : `Total value (${days}d)`}</span><span className="text-slate-50">${(amount + totalProfit).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
        </div>
        <Link href="/register" className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded bg-[#00E599] text-[#05070A] font-mono text-xs font-semibold hover:bg-[#33ECB0]">
          {es ? "Abrir bóveda con este plan" : "Open Vault With This Plan"}
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}