"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, Terminal, X } from "lucide-react";

export type DossierTab = "all" | "money" | "rules" | "rails" | "security" | "glossary";

export interface EverythingOverviewProps {
  es?: boolean;
  nowMs: number;
  userName: string;
  userEmail: string;
  referralCode: string;
  availableBalance: number;
  activePrincipal: number;
  waitingToClaim: number;
  totalRewardsClaimed: number;
  pendingDepositsTotal: number;
  dailyRate: number;
  affiliateEarned: number;
  readyToClaimCount: number;
  lockedCount: number;
  unlockedCount: number;
  activePositionsCount: number;
  earliestUnlockAt: string | null;
  twoFactorEnabled: boolean;
  backupCodesCount: number;
  whitelistedCount: number;
  checklist: { funded: boolean; claimed: boolean; twoFactor: boolean };
  onNavigate: (tab: string) => void;
  onClaimNow?: () => void;
}

const fmtUsd = (n: number, digits = 2) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(Number.isFinite(n) ? n : 0);

function fmtCountdown(ms: number): string {
  if (ms <= 0) return "Ready";
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  return `${h}h ${m}m`;
}

const RAILS = [
  ["USDT · TRC20 (Tron)", "$50", "~1 min", "Low network gas"],
  ["USDT · ERC20 (Ethereum)", "$50", "~3 min", "Standard gas"],
  ["USDT · BEP20 (BNB Chain)", "$50", "~1 min", "Low network gas"],
  ["USDT · Arbitrum One", "$50", "~1 min", "L2 low fee"],
  ["USDT · Polygon PoS", "$50", "~1 min", "Low network gas"],
  ["USDT · Solana SPL", "$50", "~30 sec", "Sub-cent fee"],
  ["Bank Wire (ACH/SEPA/SWIFT)", "$250", "1–2 biz days", "Bank fees apply"],
  ["Card (Visa / Mastercard)", "$50", "Instant", "Processor fee"],
];

const GLOSSARY = [
  ["Daily Yield (1.50% / 24h)", "Every 24 hours your active vault deposit earns 1.50% daily profit. Claim it directly into your liquid balance once each cycle completes."],
  ["7-Day Principal Lockup", "Your initial deposit stays committed for 7 calendar days so automated hedging strategies have stable margin. Withdraw principal anytime after day 7."],
  ["Claim vs. Withdraw", "Claiming moves earned daily profit into your Available Balance. Withdrawing sends Available Balance or unlocked principal to your wallet or bank."],
  ["Delta-Neutral Bot Engine", "Instead of betting on price direction, bots pair matched LONG and SHORT positions to harvest funding fees, maker rebates, and spreads."],
  ["6 Revenue Streams", "Yield is backed by funding carry, bid-ask spreads, post-only maker rebates, stablecoin LP fees, validator staking, and OTC lending."],
  ["Proof of Reserves (SHA-256)", "Client-side Merkle inclusion hash check demonstrating reserves exceed liabilities (104.8% illustrative model ratio)."],
  ["2FA & Whitelisted Payouts", "RFC 6238 Authenticator 2FA requires a rotating 6-digit code on withdrawals. Whitelisting restricts payouts to pre-approved wallets."],
];

export function EverythingOverview(props: EverythingOverviewProps) {
  const {
    es = false, nowMs, userName, userEmail, referralCode, availableBalance, activePrincipal,
    waitingToClaim, totalRewardsClaimed, pendingDepositsTotal, dailyRate, affiliateEarned,
    readyToClaimCount, lockedCount, unlockedCount, activePositionsCount, earliestUnlockAt,
    twoFactorEnabled, backupCodesCount, whitelistedCount, checklist, onNavigate, onClaimNow,
  } = props;

  const [activeTab, setActiveTab] = useState<DossierTab>("all");
  const [showChecklist, setShowChecklist] = useState(true);
  const [copiedReport, setCopiedReport] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);

  const totalEquity = activePrincipal + availableBalance + waitingToClaim;
  const dailyProjection = activePrincipal * dailyRate;
  const ratePct = (dailyRate * 100).toFixed(2);
  const doneSteps = [checklist.funded, checklist.claimed, checklist.twoFactor].filter(Boolean).length;

  const earliestUnlockText = !earliestUnlockAt
    ? activePositionsCount > 0 ? (es ? "Todo desbloqueado" : "All unlocked") : (es ? "Sin bóvedas activas" : "No active vaults")
    : nowMs > 0
      ? fmtCountdown(new Date(earliestUnlockAt).getTime() - nowMs)
      : "—";

  const nextClaimText = activePositionsCount === 0
    ? (es ? "Sin bóvedas activas" : "No active vaults")
    : readyToClaimCount > 0
      ? `${readyToClaimCount} ready (${fmtUsd(waitingToClaim)})`
      : (es ? "Acumulando (ciclo 24h)" : "Accruing (24h cycle)");

  const show = (k: DossierTab) => activeTab === "all" || activeTab === k;

  const copyReport = async () => {
    const lines = [
      "=== HELION VAULT // ACCOUNT OVERVIEW ===",
      `Account      : ${userName} (${userEmail})`,
      `Total Equity : ${fmtUsd(totalEquity)}`,
      `In Vaults    : ${fmtUsd(activePrincipal)} (${activePositionsCount} active)`,
      `Available    : ${fmtUsd(availableBalance)}`,
      `Waiting Claim: ${fmtUsd(waitingToClaim)} (${readyToClaimCount} ready)`,
      `Claimed Life : ${fmtUsd(totalRewardsClaimed)}`,
      `Daily Rate   : ${ratePct}% / 24h (+${fmtUsd(dailyProjection)}/day)`,
      `Lockup Split : ${lockedCount} locked / ${unlockedCount} unlocked`,
      `Next Unlock  : ${earliestUnlockText}`,
      `2FA Security : ${twoFactorEnabled ? "ENABLED" : "OFF"} (${backupCodesCount} backup codes)`,
      `Whitelists   : ${whitelistedCount} address(es)`,
      `Referral Code: ${referralCode} (L1 5%/8% · L2 2%/4% · L3 1%/2%)`,
      `Affiliate $  : ${fmtUsd(affiliateEarned)} lifetime`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 1800);
    } catch { /* ignore */ }
  };

  const copyRef = async () => {
    try {
      await navigator.clipboard.writeText(referralCode);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 1500);
    } catch { /* ignore */ }
  };

  const tabs: { id: DossierTab; label: string }[] = [
    { id: "all", label: es ? "Todo" : "All" },
    { id: "money", label: es ? "Saldos" : "Balances" },
    { id: "rules", label: es ? "Reglas y Límites" : "Terms & Limits" },
    { id: "rails", label: es ? "Métodos" : "Payment Rails" },
    { id: "security", label: es ? "Seguridad y Bots" : "Security & Bots" },
    { id: "glossary", label: es ? "FAQ y Glosario" : "FAQ & Glossary" },
  ];

  const steps = [
    { n: "01", title: es ? "Fondea una Bóveda" : "Fund a Yield Vault", desc: es ? "Deposita USDT (6 redes), banco o tarjeta. Mínimo $50." : "Deposit via USDT (6 chains), bank wire, or card. $50 minimum.", done: checklist.funded, btn: "[deposit]", act: () => onNavigate("deposit") },
    { n: "02", title: es ? "Reclama cada 24 Horas" : "Claim Every 24 Hours", desc: es ? "Los rendimientos se acreditan en tu balance líquido tras cada ciclo." : "Earned profit moves to your liquid balance after each 24h cycle.", done: checklist.claimed, btn: "[claim_now]", act: () => (onClaimNow ? onClaimNow() : onNavigate("overview")) },
    { n: "03", title: es ? "Protege con 2FA" : "Lock Account with 2FA", desc: es ? "Activa TOTP y guarda códigos de respaldo para retiros." : "Enable RFC 6238 Authenticator 2FA and save backup codes.", done: checklist.twoFactor, btn: "[security]", act: () => onNavigate("security") },
  ];

  return (
    <div className="space-y-4">
      {showChecklist && (
        <div className="rounded-md border border-[#1C2632] bg-[#0B0F15] overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-[#1C2632] bg-[#070B10] font-mono text-xs">
            <span className="text-slate-200 font-semibold">
              {es ? `inicio_rapido (${doneSteps}/3)` : `quick_start (${doneSteps}/3)`}
            </span>
            <button type="button" onClick={() => setShowChecklist(false)} className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-100">
              {es ? "Ocultar" : "Hide"} <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#1C2632]">
            {steps.map((s) => (
              <div key={s.n} className="p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="text-[#00E599] font-semibold">{s.n}.</span>
                    <span className={s.done ? "text-[#00E599]" : "text-slate-500"}>{s.done ? "DONE" : "OPEN"}</span>
                  </div>
                  <div className="text-sm font-semibold text-slate-100">{s.title}</div>
                  <p className="text-xs text-slate-400 leading-relaxed">{s.desc}</p>
                </div>
                <button type="button" onClick={s.act} className="self-start font-mono text-[11px] px-2.5 py-1 rounded border border-[#1C2632] bg-[#05070A] text-[#00E599] hover:border-[#00E599]/50">
                  {s.btn}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <section className="rounded-md border border-[#1C2632] bg-[#0B0F15] overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 px-5 py-3.5 border-b border-[#1C2632] bg-[#05070A]">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 font-mono text-xs">
              <Terminal className="w-3.5 h-3.5 text-[#00E599]" />
              <span className="text-slate-100 font-semibold">{es ? "Resumen de Cuenta y Plataforma" : "Account & Platform Summary"}</span>
            </div>
            <p className="text-xs text-slate-400">{es ? "Desglose completo en vivo desde PostgreSQL de saldos, límites, vías de pago y seguridad." : "Live breakdown of your balances, lockup rules, withdrawal limits, payment rails, and security status."}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!showChecklist && (
              <button type="button" onClick={() => setShowChecklist(true)} className="px-2.5 py-1.5 rounded border border-[#1C2632] font-mono text-[11px] text-slate-400 hover:text-slate-100">
                {es ? "Checklist" : "Checklist"}
              </button>
            )}
            <button type="button" onClick={copyReport} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#1C2632] bg-[#0B0F15] font-mono text-[11px] text-slate-200 hover:border-[#00E599]/40 hover:text-[#00E599] whitespace-nowrap">
              {copiedReport ? <Check className="w-3.5 h-3.5 text-[#00E599]" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedReport ? (es ? "Copiado" : "Copied report") : (es ? "Copiar reporte" : "Copy full report")}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1 px-4 py-2 border-b border-[#1C2632] bg-[#070B10] overflow-x-auto font-mono">
          {tabs.map((t) => (
            <button key={t.id} type="button" onClick={() => setActiveTab(t.id)} className={`px-3 py-1.5 rounded text-[11px] whitespace-nowrap ${activeTab === t.id ? "bg-[#00E599] text-[#05070A] font-semibold" : "text-slate-400 hover:text-slate-100 hover:bg-[#101823]"}`}>
              {t.label}
            </button>
          ))}
        </div>

        <div className="divide-y divide-[#1C2632]">
          {show("money") && (
            <div className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-100">01. {es ? "Tu Dinero y Ganancias Ahora" : "Your Money & Earnings Right Now"}</h2>
                <button type="button" onClick={() => onNavigate("transactions")} className="inline-flex items-center gap-1 font-mono text-[11px] text-[#00E599] hover:underline">
                  {es ? "Ver historial" : "Open full ledger"} <ExternalLink className="w-3 h-3" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-[#1C2632] rounded bg-[#05070A] divide-y sm:divide-y-0 sm:divide-x divide-[#1C2632]">
                <Cell label={es ? "Valor Total" : "Total Account Value"} value={fmtUsd(totalEquity)} note="Principal + available + claimable" accent />
                <Cell label={es ? "En Bóvedas" : "Working in Vaults"} value={fmtUsd(activePrincipal)} note={`${activePositionsCount} active vault(s)`} />
                <Cell label={es ? "Disponible Líquido" : "Liquid Available Balance"} value={fmtUsd(availableBalance)} note="Ready to withdraw or redeposit" />
                <Cell label={es ? "Por Reclamar" : "Waiting to Claim"} value={fmtUsd(waitingToClaim)} note={`${readyToClaimCount} ready · ${fmtUsd(totalRewardsClaimed)} claimed`} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-2 text-xs font-mono tabular-nums">
                <Row k="Earning / hour" v={`+${fmtUsd(dailyProjection / 24)}`} />
                <Row k="Earning / 24h" v={`+${fmtUsd(dailyProjection)}`} hi />
                <Row k="Earning / 7d" v={`+${fmtUsd(dailyProjection * 7)}`} />
                <Row k="Earning / 30d" v={`+${fmtUsd(dailyProjection * 30)}`} />
                <Row k="Pending deposits" v={fmtUsd(pendingDepositsTotal)} />
                <Row k="Affiliate lifetime" v={fmtUsd(affiliateEarned)} />
                <Row k="Next claim window" v={nextClaimText} />
                <Row k="Earliest unlock" v={earliestUnlockText} />
              </div>
            </div>
          )}

          {show("rules") && (
            <div className="p-5 space-y-3">
              <h2 className="text-sm font-semibold text-slate-100">02. {es ? "Reglas Exactas, Tasas y Límites" : "Exact Rules, Rates & Limits"}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2 text-xs font-mono tabular-nums">
                <Row k="Daily yield rate" v={`${ratePct}% / 24h`} hi />
                <Row k="Principal lockup" v="7 calendar days" />
                <Row k="Claim cycle" v="Every 24 hours" />
                <Row k="Minimum deposit" v="$50.00" />
                <Row k="Minimum withdrawal" v="$25.00" />
                <Row k="Vault lock split" v={`${lockedCount} locked · ${unlockedCount} unlocked`} />
                <Row k="Deposit bonus tiers" v="L1 5% / L2 2% / L3 1%" />
                <Row k="Yield share tiers" v="L1 8% / L2 4% / L3 2%" />
                <Row k="Your referral code" v={
                  <button type="button" onClick={copyRef} className="inline-flex items-center gap-1.5 text-[#00E599] hover:underline">
                    <span>{referralCode}</span>
                    {copiedRef ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  </button>
                } />
                <Row k="Ledger integrity" v="Double-entry PostgreSQL" />
              </div>
            </div>
          )}

          {show("rails") && (
            <div className="p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-100">03. {es ? "Métodos de Pago Aceptados" : "Accepted Payment Methods"}</h2>
                <button type="button" onClick={() => onNavigate("deposit")} className="inline-flex items-center gap-1 font-mono text-[11px] text-[#00E599] hover:underline">
                  {es ? "Depositar ahora" : "Deposit now"} <ExternalLink className="w-3 h-3" />
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono text-xs tabular-nums">
                  <thead>
                    <tr className="border-b border-[#1C2632] text-[11px] text-slate-400">
                      <th className="py-2 pr-4 font-normal">Rail</th>
                      <th className="py-2 px-3 font-normal">Status</th>
                      <th className="py-2 px-3 font-normal text-right">Min Deposit</th>
                      <th className="py-2 px-3 font-normal text-right">Typical Speed</th>
                      <th className="py-2 pl-3 font-normal text-right">Fee Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1C2632]/60">
                    {RAILS.map(([rail, min, speed, fee]) => (
                      <tr key={rail}>
                        <td className="py-2 pr-4 text-slate-100 whitespace-nowrap">{rail}</td>
                        <td className="py-2 px-3 text-[#00E599]">OPEN</td>
                        <td className="py-2 px-3 text-right text-slate-200">{min}</td>
                        <td className="py-2 px-3 text-right text-slate-300">{speed}</td>
                        <td className="py-2 pl-3 text-right text-slate-400">{fee}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {show("security") && (
            <div className="p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-100">04. {es ? "Seguridad, Custodia y Bots" : "Security, Custody & Strategy Engines"}</h2>
                <button type="button" onClick={() => onNavigate("security")} className="inline-flex items-center gap-1 font-mono text-[11px] text-[#00E599] hover:underline">
                  {es ? "Gestionar seguridad" : "Manage security"} <ExternalLink className="w-3 h-3" />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2 text-xs font-mono tabular-nums">
                <Row k="Two-Factor Auth (2FA)" v={twoFactorEnabled ? "ENABLED" : "OFF (Recommended)"} hi={twoFactorEnabled} warn={!twoFactorEnabled} />
                <Row k="Backup recovery codes" v={`${backupCodesCount} unused`} />
                <Row k="Whitelisted wallets" v={`${whitelistedCount} saved`} />
                <Row k="Bot engines" v="4/4 configured (Funding · MM · Router · Risk)" hi />
                <Row k="Proof of Reserves" v="104.8% illustrative SHA-256 check" hi />
                <Row k="Custody & API scope" v="MPC 3-of-5 · Trade-only APIs" />
                <Row k="Auth protection" v="bcrypt cost 12 · HTTP-only HS256 JWT" />
              </div>
            </div>
          )}

          {show("glossary") && (
            <div className="p-5 space-y-3">
              <h2 className="text-sm font-semibold text-slate-100">05. {es ? "FAQ y Glosario" : "FAQ & Glossary"}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-4">
                {GLOSSARY.map(([term, def]) => (
                  <div key={term} className="border-t border-[#1C2632] pt-3 space-y-1">
                    <div className="font-mono text-xs font-semibold text-[#00E599]">{term}</div>
                    <p className="text-xs text-slate-300 leading-relaxed">{def}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function Cell({ label, value, note, accent = false }: { label: string; value: string; note: string; accent?: boolean }) {
  return (
    <div className="p-4 space-y-1">
      <div className="font-mono text-[11px] text-slate-400">{label}</div>
      <div className={`font-mono text-xl font-semibold tabular-nums ${accent ? "text-[#00E599]" : "text-slate-100"}`}>{value}</div>
      <p className="text-[11px] text-slate-500">{note}</p>
    </div>
  );
}

function Row({ k, v, hi = false, warn = false }: { k: string; v: React.ReactNode; hi?: boolean; warn?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5 border-b border-[#1C2632]/60">
      <span className="text-slate-400">{k}</span>
      <span className={`text-right font-medium ${warn ? "text-rose-400" : hi ? "text-[#00E599]" : "text-slate-100"}`}>{v}</span>
    </div>
  );
}