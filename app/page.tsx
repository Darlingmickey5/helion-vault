"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ChevronDown, ShieldCheck } from "lucide-react";
import { useLanguage } from "@/src/context/LanguageContext";
import { LanguageSwitcher } from "@/src/components/LanguageSwitcher";
import { ThemeSwitcher } from "@/src/components/ThemeSwitcher";
import { BotTerminal } from "@/src/components/BotTerminal";
import { PlatformSpecSheet } from "@/src/components/PlatformSpecSheet";
import { YieldCalculator } from "@/src/components/YieldCalculator";
import { ProofOfReservesCard } from "@/src/components/ProofOfReservesCard";
import { SecurityMatrix } from "@/src/components/SecurityMatrix";

const BOTS = [
  {
    code: "01.", weight: "35%", span: "lg:col-span-7",
    en: { name: "Funding-Rate & Basis Arbitrage Bot", sum: "Captures positive perpetual swap funding spreads by holding matched spot assets against short perpetual contracts in delta-neutral pairs.", mech: "A time-series forecasting model evaluates funding velocity, open-interest skew, and borrow rates across tier-one venues every 15 seconds, rotating hedges automatically when net yield drops below threshold." },
    es: { name: "Bot de Arbitraje de Funding y Basis", sum: "Captura tasas positivas de financiamiento manteniendo posiciones spot largas frente a perpetuos cortos en equilibrio delta-neutral.", mech: "Un modelo de series temporales evalúa velocidad del funding, interés abierto y préstamo cada 15 segundos, rotando coberturas automáticamente." },
    metrics: [["Net Market Delta", "±0.02%"], ["Rebalance Window", "Every 15s"], ["Max Leverage Cap", "2.0x"]],
  },
  {
    code: "02.", weight: "30%", span: "lg:col-span-5",
    en: { name: "Statistical Market-Making Bot", sum: "Places dual-sided limit orders around mid-market fair value to earn maker rebates and bid-ask spreads on deep BTC, ETH, and stablecoin pairs.", mech: "Online reinforcement logic adjusts quote width and order skew based on order-book imbalance, short-horizon volatility, and toxic-flow detection scores." },
    es: { name: "Bot de Market-Making Estadístico", sum: "Coloca órdenes límite en ambos lados del valor justo para obtener diferenciales bid-ask y reembolsos maker en pares profundos.", mech: "Lógica adaptativa ajusta el ancho de cotización según el desequilibrio del libro y la volatilidad realizada." },
    metrics: [["Fill Target", "Maker-only"], ["Inventory Skew Stop", "1.5%"], ["Active Venues", "6 Books"]],
  },
  {
    code: "03.", weight: "20%", span: "lg:col-span-5",
    en: { name: "Cross-Chain Liquidity & Peg Router", sum: "Moves idle USDT across Arbitrum, Tron, Solana, Polygon, BNB Chain, and Ethereum to capture peg dislocations and short-term lending demand.", mech: "Gas-aware routing computes net slippage, bridge finality, and instant exit liquidity before transferring tranches, keeping withdrawal rails continuously funded." },
    es: { name: "Enrutador de Liquidez Multicadena", sum: "Traslada USDT entre Arbitrum, Tron, Solana, Polygon, BNB Chain y Ethereum para capturar desviaciones de paridad y demanda de liquidez.", mech: "El cálculo sensible al gas evalúa deslizamiento y finalidad antes de mover tramos, manteniendo fondos listos para retiros." },
    metrics: [["Chains Monitored", "6 Networks"], ["Hot Reserve Floor", "18% Pool"], ["Settlement Logic", "MEV-Safe"]],
  },
  {
    code: "04.", weight: "15%", span: "lg:col-span-7",
    en: { name: "Volatility Regime & Risk Sentinel", sum: "A dedicated supervisory engine holding liquid reserves and dynamically throttling position sizes during liquidation cascades or de-peg events.", mech: "Continuously monitors cross-venue order depth, correlation spikes, and stablecoin deviations. On anomaly breach, it halts new risk entries and shifts to flat cash reserves." },
    es: { name: "Centinela de Riesgo y Volatilidad", sum: "Motor supervisor dedicado que mantiene reservas líquidas y reduce exposición ante cascadas de liquidación o desvinculaciones.", mech: "Vigila profundidad entre mercados y desviaciones de stablecoins; ante anomalías, detiene entradas y pasa a reserva líquida." },
    metrics: [["Circuit Breaker", "2.5σ Move"], ["Reserve Buffer", "15% Cash"], ["Response Time", "< 400ms"]],
  },
];

const LAYERS = [
  {
    id: "ingest", label: ["01. Signal Ingestion", "01. Ingesta de Señales"],
    head: ["Normalized order-book & derivatives telemetry", "Telemetría normalizada de libros y derivados"],
    body: ["Aggregates L2 order-book snapshots, perpetual funding intervals, on-chain stablecoin flow alerts, and gas estimators across six networks into a unified feature bus.", "Agrega instantáneas L2, intervalos de funding, flujos on-chain de stablecoins y gas en seis redes dentro de un bus unificado."],
    bullets: ["Filters anomalous wick prints and stale venue feeds before inference", "Measures cross-exchange bid/ask divergence in real time", "Tracks stablecoin mint/burn imbalances and bridge queue latency"],
    specs: [["Data Streams", "140+ feeds"], ["Normalization", "Outlier-clipped"], ["Clock Sync", "UTC monotonic"]],
  },
  {
    id: "inference", label: ["02. Model Inference", "02. Inferencia"],
    head: ["Ensemble forecasting & confidence gating", "Pronóstico ensemble y filtro de confianza"],
    body: ["Gradient-boosted volatility estimators and regime classifiers score candidate trades against live fees, slippage curves, and expected holding time.", "Estimadores de volatilidad evalúan cada operación frente a comisiones, slippage y tiempo esperado antes de aprobarla."],
    bullets: ["Rejects low-conviction spreads when expected slippage erodes edge", "Dynamically adjusts sizing via fractional Kelly risk constraints", "Tags every execution intent with a strategy version and rationale ID"],
    specs: [["Edge Threshold", "≥ 6.5 bps net"], ["Sizing Rule", "Volatility-scaled"], ["Fallback Mode", "Flat cash reserve"]],
  },
  {
    id: "execution", label: ["03. Order Execution", "03. Ejecución"],
    head: ["Split-order routing & automated delta hedging", "Enrutamiento fragmentado y cobertura automática"],
    body: ["Approved allocations execute as post-only maker slices or atomic cross-venue legs, minimizing market impact while maintaining matched hedge neutrality.", "Las órdenes aprobadas se ejecutan como maker post-only o tramos atómicos cruzados manteniendo neutralidad."],
    bullets: ["Auto-cancels resting quotes upon rapid mid-price drift", "Simultaneous spot + perpetual leg verification prevents naked exposure", "Liquidity router respects chain confirmation and fee budgets"],
    specs: [["Order Policy", "Post-only / IOC"], ["Hedge Ratio", "0.98 – 1.02"], ["Max Slippage", "4 bps hard cap"]],
  },
  {
    id: "settlement", label: ["04. Settlement & Audit", "04. Liquidación y Auditoría"],
    head: ["24-hour yield attribution & reserve reporting", "Atribución cada 24h e informes de reserva"],
    body: ["Completed cycle PnL is reconciled against user vault balances, affiliate tiers (5% / 2% / 1% deposit · 8% / 4% / 2% yield), and reserves inside a double-entry PostgreSQL ledger.", "El PnL realizado se concilia con los saldos de cada bóveda, afiliados y reservas en un libro mayor de doble entrada."],
    bullets: ["Tracks principal lock timers independently per deposit tranche", "Separates user liabilities from operational treasury liquidity pools", "Exports CSV audit statements with reference hashes and timestamps"],
    specs: [["Claim Cadence", "Every 24 hours"], ["Principal Lock", "7 days initial"], ["Audit Trail", "Full CSV export"]],
  },
];

const SEC_ITEMS = [
  ["mpc.threshold", "3-of-5 shards", "MPC Quorum Custody", "Multi-party computation splits signing shards across isolated hardware enclaves. Treasury settlements require quorum approval."],
  ["api.scope", "0 withdraw scopes", "Trade-Only Exchange Sub-Accounts", "Bot engines execute through scoped API keys with withdrawal permissions disabled at the exchange layer."],
  ["payout.timelock", "24h cooling delay", "Withdrawal Timelocks & Whitelisting", "Payouts route exclusively to pre-approved destination addresses with velocity caps and mandatory 2FA confirmation."],
  ["reserve.isolation", "82% cold / 18% hot", "Segregated Reserves & Hot-Wallet Caps", "Investor liabilities are accounted separately from operational liquidity across six networks."],
  ["auth.crypto", "bcrypt 12 + TOTP", "Hardened Auth & HTTP-Only Sessions", "Passwords hash with bcrypt (cost 12), HTTP-only HS256 JWT cookies, and live 6-digit RFC 6238 TOTP codes."],
  ["risk.sentinel", "2.5σ / <400ms", "Sub-Second Risk Circuit Breakers", "Supervisory Risk Sentinel monitors correlation spikes, peg drift, and depth—halting entries on 2.5σ anomalies."],
];

const THREATS = [
  ["If a trading bot node is compromised", "API keys lack withdrawal or transfer scope. Exposure is capped inside that sub-account margin limit and killed automatically on abnormal order velocity."],
  ["If an account password is leaked", "Attackers cannot withdraw without your live RFC 6238 TOTP token or approved whitelist address, and changes trigger audit alerts."],
  ["If USDT de-pegs or volatility spikes", "Risk Sentinel triggers a hard circuit breaker below 400ms, cancels resting maker quotes, closes excess leverage, and holds flat liquid reserves."],
];

const FAQS = [
  ["How are the 1.50% daily rewards distributed?", "Returns accrue continuously against your active vault principal and unlock for claiming every 24 hours. Initial principal remains locked for 7 days before release. Digital asset trading carries market risk."],
  ["How does Helion Vault protect capital beyond standard login security?", "Beyond bcrypt cost-12 auth, HTTP-only JWT sessions, and RFC 6238 TOTP 2FA, execution keys are trade-only with zero withdrawal scope, payouts enforce address whitelisting, and reserves sit behind segregated hot-wallet caps."],
  ["Which funding methods are supported?", "USDT across Tron (TRC20), Ethereum (ERC20), BNB Chain (BEP20), Arbitrum One, Polygon PoS, and Solana SPL, alongside Bank Wire (ACH/SEPA/SWIFT) and Visa/Mastercard checkout."],
  ["How does the 3-tier affiliate program work?", "Direct referrals (Level 1) earn 5% deposit bonus and 8% of daily yield rewards; Level 2 earns 2% / 4%; Level 3 earns 1% / 2%. Track downline volume and earnings live in the Affiliates tab."],
];

export default function HomePage() {
  const { lang, setLang } = useLanguage();
  const es = lang === "es";
  const [activeLayerId, setActiveLayerId] = useState("ingest");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const activeLayer = LAYERS.find((l) => l.id === activeLayerId) ?? LAYERS[0];

  const stats = [
    [es ? "Rendimiento Diario" : "Daily Yield", es ? "1.50% / día" : "1.50% / day", es ? "$15/día por $1,000" : "$15/day per $1,000", true],
    [es ? "Bloqueo Inicial" : "Principal Lockup", es ? "7 Días" : "7 Days", es ? "Retiro libre después" : "Withdraw anytime after", false],
    [es ? "Vías de Pago" : "Payment Rails", es ? "8 Métodos" : "8 Methods", es ? "6 redes USDT · Banco · Tarjeta" : "6 USDT chains · Wire · Card", false],
    [es ? "Seguridad" : "Security", "2FA + PoR", es ? "104.8% reservas · API solo-trade" : "104.8% reserves · trade-only APIs", false],
  ] as const;

  const steps = es
    ? [
        ["01.", "Deposita fondos", "Usa USDT (TRC20, ERC20, BEP20, Arbitrum, Polygon, Solana), transferencia o tarjeta. Mínimo $50."],
        ["02.", "Cobertura automatizada", "Motores cuantitativos capturan diferenciales de funding, rebajas maker, tarifas LP y préstamos."],
        ["03.", "Reclama cada 24 horas", "El rendimiento se acumula continuamente y se reclama cada 24h directo a tu balance líquido."],
        ["04.", "Retira tras 7 días", "El capital se desbloquea tras 7 días calendario. Retira o mantén activo para seguir ganando 1.50% diario."],
      ]
    : [
        ["01.", "Deposit funds", "Fund via USDT (TRC20, ERC20, BEP20, Arbitrum, Polygon, Solana), bank wire, or card. Minimum deposit is $50."],
        ["02.", "Automated hedging", "Quantitative bots capture funding spreads, maker rebates, LP fees, and lending yield without manual trading."],
        ["03.", "Claim every 24 hours", "Daily yield accrues continuously. Claim rewards once every 24 hours directly into your available liquid balance."],
        ["04.", "Withdraw after 7 days", "Principal unlocks after 7 calendar days. Withdraw at any time or keep capital deployed to continue earning 1.50% daily."],
      ];

  return (
    <div className="min-h-screen text-slate-100">
      <header className="sticky top-0 z-30 border-b border-[#1C2632] bg-[#05070A]/90 backdrop-blur-md">
        <div className="max-w-[1280px] mx-auto h-14 px-4 sm:px-8 flex items-center justify-between gap-4">
          <a href="#top" className="font-mono text-sm font-semibold tracking-tight text-slate-100 whitespace-nowrap shrink-0">
            helion<span className="text-[#00E599]">.vault</span>
          </a>
          <nav className="hidden md:flex items-center gap-6 font-mono text-xs text-slate-400">
            <a href="#overview" className="hover:text-[#00E599] transition-colors">{es ? "Resumen" : "Overview"}</a>
            <a href="#how-it-works" className="hover:text-[#00E599] transition-colors">{es ? "Cómo Funciona" : "How It Works"}</a>
            <a href="#ai-bots" className="hover:text-[#00E599] transition-colors">{es ? "Bots de IA" : "AI Trading Bots"}</a>
            <a href="#security" className="hover:text-[#00E599] transition-colors">{es ? "Seguridad" : "Security"}</a>
          </nav>
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:block"><ThemeSwitcher compact /></div>
            <LanguageSwitcher />
            <Link href="/login" className="hidden sm:inline-flex px-3 py-1.5 font-mono text-xs text-slate-300 hover:text-slate-100 whitespace-nowrap">
              {es ? "Iniciar Sesión" : "Sign In"}
            </Link>
            <Link href="/register" className="px-3.5 py-1.5 rounded font-mono text-xs font-medium bg-[#00E599] text-[#05070A] hover:bg-[#33ECB0] whitespace-nowrap">
              {es ? "Crear Cuenta" : "Create Account"}
            </Link>
          </div>
        </div>
      </header>

      <main id="top" className="max-w-[1280px] mx-auto px-4 sm:px-8">
        <section className="py-10 md:py-16 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="font-mono text-xs text-[#00E599] tracking-wide">
                {es ? "1.50% rendimiento diario · cobro cada 24h · bloqueo inicial 7 días" : "1.50% daily yield · 24h claim cycle · 7-day principal lockup"}
              </p>
              <h1 className="font-display font-semibold tracking-tight text-slate-50 leading-[1.08]" style={{ fontSize: "clamp(2.1rem, 3.8vw, 3.25rem)" }}>
                {es ? "Gana 1.50% diario sobre tu depósito." : "Earn 1.50% daily on your deposit."}
              </h1>
              <p className="text-sm sm:text-base text-slate-400 leading-relaxed max-w-xl">
                {es ? "Deposita $1,000, genera $15 diarios, reclama cada 24 horas y retira tu capital tras 7 días. Vías: 6 redes USDT, banco y tarjeta." : "Deposit $1,000, earn $15 every day, claim rewards every 24 hours, and withdraw principal after 7 days. Supported rails: 6 USDT networks, bank wire, and card."}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link href="/register" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md font-mono text-xs font-semibold bg-[#00E599] text-[#05070A] hover:bg-[#33ECB0]">
                  {es ? "Crear Cuenta" : "Create Account"}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link href="/dashboard" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md font-mono text-xs font-medium bg-[#0B0F15] border border-[#243242] text-slate-200 hover:border-[#00E599]/50">
                  {es ? "Abrir Panel" : "Live Dashboard"}
                </Link>
              </div>
            </div>
            <div className="lg:col-span-6"><BotTerminal /></div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-[#1C2632] rounded-lg bg-[#0B0F15] divide-y sm:divide-y-0 sm:divide-x divide-[#1C2632]">
            {stats.map(([label, val, sub, accent]) => (
              <div key={label} className="p-5 space-y-1">
                <p className="font-mono text-[11px] text-slate-500">{label}</p>
                <p className={`font-mono text-2xl font-semibold tabular-nums ${accent ? "text-[#00E599]" : "text-slate-100"}`}>{val}</p>
                <p className="text-xs text-slate-500">{sub}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="overview" className="py-10 border-t border-[#1C2632] space-y-5">
          <PlatformSpecSheet es={es} />
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#1C2632] bg-[#0B0F15] px-5 py-4">
            <p className="text-xs sm:text-sm text-slate-300">{es ? "¿Listo para verlo en vivo? Crea tu cuenta o abre el panel interactivo." : "Ready to see it live? Open your account or jump straight into the interactive dashboard."}</p>
            <div className="flex items-center gap-2.5 font-mono text-xs">
              <Link href="/dashboard" className="px-4 py-2 rounded border border-[#243242] text-slate-200 hover:border-[#00E599]/50">{es ? "Abrir Panel" : "Open Dashboard"}</Link>
              <Link href="/register" className="px-4 py-2 rounded bg-[#00E599] text-[#05070A] font-semibold hover:bg-[#33ECB0]">{es ? "Crear Cuenta" : "Create Account"}</Link>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="py-14 border-t border-[#1C2632] space-y-8">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl font-semibold text-slate-100">{es ? "Cómo funciona" : "How it works"}</h2>
            <p className="text-sm text-slate-400">{es ? "Ejecución automatizada de depósito a retiro — términos claros, temporizadores en vivo y total visibilidad." : "Automated execution from deposit to withdrawal — clear terms, transparent timers, and full balance visibility."}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border border-[#1C2632] rounded-lg bg-[#0B0F15] divide-y md:divide-y-0 md:divide-x divide-[#1C2632]">
            {steps.map(([num, title, desc]) => (
              <div key={num} className="p-5 space-y-2.5">
                <span className="font-mono text-xs font-semibold text-[#00E599]">{num}</span>
                <h3 className="text-sm font-semibold text-slate-100">{title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
          <YieldCalculator dailyRatePct={1.5} es={es} />
        </section>

        <section id="ai-bots" className="py-14 border-t border-[#1C2632] space-y-8">
          <div className="max-w-3xl space-y-2">
            <h2 className="text-2xl font-semibold text-slate-100">{es ? "Dentro del sistema de bots de trading con IA" : "Inside the AI trading bot suite"}</h2>
            <p className="text-sm text-slate-400">{es ? "Helion Vault asigna capital a cuatro motores cuantitativos diseñados para capturar diferenciales de microestructura automáticamente." : "Instead of relying on directional speculation, Helion Vault allocates capital across four quantitative bot engines engineered to harvest market microstructure spreads and manage volatility automatically."}</p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {BOTS.map((bot) => {
              const t = es ? bot.es : bot.en;
              return (
                <article key={bot.code} className={`${bot.span} rounded-lg border border-[#1C2632] bg-[#0B0F15] p-6 flex flex-col justify-between gap-5`}>
                  <div className="space-y-3">
                    <div className="flex items-baseline justify-between font-mono text-xs">
                      <span className="font-semibold text-[#00E599]">{bot.code}</span>
                      <span className="text-slate-400">weight: <strong className="text-slate-100">{bot.weight}</strong></span>
                    </div>
                    <h3 className="text-lg font-semibold text-slate-100">{t.name}</h3>
                    <p className="text-sm text-slate-300 leading-relaxed">{t.sum}</p>
                    <p className="text-xs text-slate-400 leading-relaxed font-mono">{t.mech}</p>
                  </div>
                  <div className="grid grid-cols-3 gap-4 pt-4 border-t border-[#1C2632]">
                    {bot.metrics.map(([l, v]) => (
                      <div key={l}>
                        <div className="text-[11px] text-slate-500">{l}</div>
                        <div className="font-mono text-xs font-semibold text-[#00E599] mt-0.5 tabular-nums">{v}</div>
                      </div>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section id="architecture" className="py-14 border-t border-[#1C2632] space-y-8">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl font-semibold text-slate-100">{es ? "Pipeline de ejecución y controles cuantitativos" : "Execution pipeline & quantitative controls"}</h2>
            <p className="text-sm text-slate-400">{es ? "Explora cada capa desde la ingesta de telemetría hasta la liquidación y auditoría." : "Explore each layer of the automated trading pipeline from raw market telemetry ingestion through hedging, settlement, and ledger auditability."}</p>
          </div>
          <div className="rounded-lg border border-[#1C2632] bg-[#0B0F15] overflow-hidden">
            <div className="flex flex-wrap gap-1 p-2 border-b border-[#1C2632] bg-[#070B10] font-mono">
              {LAYERS.map((l) => (
                <button key={l.id} type="button" onClick={() => setActiveLayerId(l.id)} className={`px-3.5 py-2 rounded text-xs font-medium whitespace-nowrap ${activeLayer.id === l.id ? "bg-[#00E599] text-[#05070A]" : "text-slate-400 hover:text-slate-100 hover:bg-[#121923]"}`}>
                  {es ? l.label[1] : l.label[0]}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 p-6 sm:p-8">
              <div className="lg:col-span-2 space-y-4">
                <h3 className="text-lg font-semibold text-slate-100">{es ? activeLayer.head[1] : activeLayer.head[0]}</h3>
                <p className="text-sm text-slate-300 leading-relaxed">{es ? activeLayer.body[1] : activeLayer.body[0]}</p>
                <ul className="space-y-2 font-mono text-xs text-slate-400">
                  {activeLayer.bullets.map((b) => (<li key={b} className="flex gap-2"><span className="text-[#00E599]">&gt;</span><span>{b}</span></li>))}
                </ul>
              </div>
              <div className="lg:border-l lg:border-[#1C2632] lg:pl-8 space-y-4 font-mono">
                {activeLayer.specs.map(([k, v]) => (
                  <div key={k} className="pb-3.5 border-b border-[#1C2632] last:border-b-0 last:pb-0">
                    <div className="text-[11px] text-slate-500">{k}</div>
                    <div className="text-sm font-semibold text-slate-100 mt-1">{v}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="security" className="py-14 border-t border-[#1C2632] space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <h2 className="text-2xl font-semibold text-slate-100">{es ? "Arquitectura de seguridad en profundidad" : "Defense-in-depth security architecture"}</h2>
              <p className="text-sm text-slate-400">{es ? "Capital y acceso aislados por custodia criptográfica, permisos restringidos y cortacircuitos." : "Capital and account access are isolated by cryptographic custody boundaries, restricted execution permissions, and automated anomaly breakers."}</p>
            </div>
            <div className="inline-flex items-center gap-2 font-mono text-xs text-[#00E599]">
              <ShieldCheck className="w-4 h-4" />
              <span>MPC 3/5 · Trade-Only APIs · TOTP 2FA</span>
            </div>
          </div>
          <ProofOfReservesCard es={es} />
          <SecurityMatrix />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {SEC_ITEMS.map(([tag, spec, title, desc]) => (
              <div key={tag} className="rounded-lg border border-[#1C2632] bg-[#0B0F15] p-5 space-y-2">
                <div className="flex items-center justify-between font-mono text-[11px]">
                  <span className="text-[#00E599]">{tag}</span>
                  <span className="text-slate-500">{spec}</span>
                </div>
                <h3 className="text-sm font-semibold text-slate-100">{title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
          <div className="space-y-3">
            <h3 className="font-mono text-xs text-slate-400 uppercase tracking-wider">{es ? "Contención de fallos y radio de impacto" : "Blast-radius & failure containment"}</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 border border-[#1C2632] rounded-lg bg-[#0B0F15] divide-y md:divide-y-0 md:divide-x divide-[#1C2632]">
              {THREATS.map(([scenario, response]) => (
                <div key={scenario} className="p-5 space-y-2">
                  <p className="font-mono text-xs font-semibold text-slate-100">{scenario}</p>
                  <p className="text-xs text-slate-400 leading-relaxed">{response}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-14 border-t border-[#1C2632] space-y-6">
          <h2 className="text-2xl font-semibold text-slate-100">{es ? "Preguntas frecuentes" : "Frequently asked questions"}</h2>
          <div className="divide-y divide-[#1C2632] border-y border-[#1C2632]">
            {FAQS.map(([q, a], idx) => (
              <div key={q}>
                <button type="button" onClick={() => setOpenFaq(openFaq === idx ? null : idx)} className="w-full py-4 flex items-center justify-between gap-4 text-left">
                  <span className="text-sm sm:text-base font-medium text-slate-100">{q}</span>
                  <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${openFaq === idx ? "rotate-180" : ""}`} />
                </button>
                {openFaq === idx && <p className="pb-4 text-xs sm:text-sm text-slate-400 leading-relaxed max-w-3xl">{a}</p>}
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-[#1C2632] bg-[#070B10]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-2xl">
            <div className="font-mono text-sm font-semibold text-slate-100">helion<span className="text-[#00E599]">.vault</span></div>
            <p className="text-xs text-slate-500">{es ? "Helion Vault · Interfaz de tesorería algorítmica multicadena. Las estrategias implican riesgo de mercado." : "Helion Vault · Multi-chain algorithmic treasury interface. Digital asset strategies involve market risk; past or modeled rates do not guarantee future returns."}</p>
          </div>
          <div className="flex flex-wrap items-center gap-5 font-mono text-xs text-slate-400">
            <div className="sm:hidden"><ThemeSwitcher compact /></div>
            <button type="button" onClick={() => setLang(es ? "en" : "es")} className="hover:text-[#00E599]">{es ? "EN" : "ES"}</button>
            <Link href="/login" className="hover:text-slate-100">{es ? "Iniciar Sesión" : "Sign In"}</Link>
            <Link href="/register" className="hover:text-slate-100">{es ? "Crear Cuenta" : "Create Account"}</Link>
            <span className="text-slate-600">© 2026 Helion Vault</span>
          </div>
        </div>
      </footer>
    </div>
  );
}