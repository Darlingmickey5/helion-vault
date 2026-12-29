"use client";

import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Terminal } from "lucide-react";

type BotKind = "funding" | "mm" | "router" | "risk" | "yield" | "deposit";
type Side = "LONG" | "SHORT";
type AssetSymbol = "BTC" | "ETH" | "SOL" | "BNB" | "ARB" | "AVAX" | "LINK";

interface LogLine {
  id: number;
  ts: string;
  bot: BotKind;
  side?: Side;
  venue: string;
  msg: string;
  delta?: string;
  pnlValue?: number;
  volumeUsd?: number;
  latencyMs?: number;
  revenueKey?: keyof RevenueStreams;
  tone?: "pos" | "neg" | "neutral" | "err";
}

interface RevenueStreams {
  tradeSpread: number;
  fundingCarry: number;
  makerRebates: number;
  lpFees: number;
  stakingYield: number;
  treasuryLending: number;
}

interface OpenLeg {
  id: string;
  asset: AssetSymbol;
  side: Side;
  venue: string;
  sizeUsd: number;
  entryPrice: number;
  leverage: string;
  fundingBps: number;
}

interface SessionStats {
  fills: number;
  wins: number;
  losses: number;
  grossWin: number;
  grossLoss: number;
  netPnl: number;
  volumeUsd: number;
  avgLatencyMs: number;
  latencyCount: number;
  maxDrawdownPct: number;
  peakEquityDelta: number;
  sharpe: number;
  longCount: number;
  shortCount: number;
  revenues: RevenueStreams;
}

const BASE_PRICES: Record<AssetSymbol, number> = {
  BTC: 94180, ETH: 3412, SOL: 214.6, BNB: 688.4, ARB: 1.184, AVAX: 46.82, LINK: 24.16,
};
const DECIMALS: Record<AssetSymbol, number> = {
  BTC: 2, ETH: 2, SOL: 2, BNB: 2, ARB: 4, AVAX: 2, LINK: 3,
};
const ASSETS = Object.keys(BASE_PRICES) as AssetSymbol[];
const PERP_VENUES = ["BINANCE-PERP", "OKX-SWAP", "BYBIT-PERP", "DERIBIT", "HYPERLIQUID"] as const;
const SPOT_VENUES = ["BYBIT-SPOT", "COINBASE-PRO", "KRAKEN", "OKX-SPOT", "BINANCE-SPOT"] as const;
const CHAINS = ["TRC20", "ERC20", "BEP20", "ARB", "POLYGON", "SOL"] as const;
const DEX_POOLS = ["CURVE-3POOL", "UNISWAP-V3", "PENDLE-PT", "AAVE-V3", "LIDO-STETH"] as const;
const LENDING_DESKS = ["MAPLE-POOL", "AAVE-INST", "MORPHO-VAULT", "COMPOUND-V3"] as const;

const BOT_COLORS: Record<BotKind, string> = {
  funding: "text-[#00E599]",
  mm: "text-sky-400",
  router: "text-indigo-300",
  risk: "text-amber-400",
  yield: "text-violet-300",
  deposit: "text-[#00E599] font-semibold",
};

const REV_LABELS: { key: keyof RevenueStreams; label: string; color: string }[] = [
  { key: "fundingCarry", label: "Funding Carry", color: "text-[#00E599]" },
  { key: "tradeSpread", label: "Trade Spreads", color: "text-sky-400" },
  { key: "makerRebates", label: "Maker Rebates", color: "text-indigo-300" },
  { key: "lpFees", label: "LP Pool Fees", color: "text-violet-300" },
  { key: "stakingYield", label: "Validator Staking", color: "text-cyan-300" },
  { key: "treasuryLending", label: "OTC / Lending", color: "text-amber-300" },
];

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const randInt = (min: number, max: number) => Math.floor(rand(min, max + 1));
const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];
const randHex = (len: number) => Array.from({ length: len }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");
const fmtPx = (a: AssetSymbol, p: number) => p.toLocaleString("en-US", { minimumFractionDigits: DECIMALS[a], maximumFractionDigits: DECIMALS[a] });
const fmtUsdS = (v: number) => `${v >= 0 ? "+" : "-"}$${Math.abs(v).toFixed(2)}`;
const fmtCompact = (v: number) => (v >= 1_000_000 ? `$${(v / 1_000_000).toFixed(2)}M` : v >= 1_000 ? `$${(v / 1_000).toFixed(1)}k` : `$${v.toFixed(0)}`);
const timeStr = (offsetMs = 0) => {
  const d = new Date(Date.now() + offsetMs);
  return `${d.toISOString().slice(11, 19)}.${String(d.getUTCMilliseconds()).padStart(3, "0")}`;
};

function initialStats(ratePct: number): SessionStats {
  const scale = Math.max(0.5, Math.min(2.5, ratePct / 1.5));
  const fills = randInt(44, 72);
  const wins = Math.min(fills - 3, Math.round(fills * rand(0.86, 0.93)));
  const losses = fills - wins;
  const grossWin = Number((wins * rand(28, 46) * scale).toFixed(2));
  const grossLoss = Number((losses * rand(6, 14) * scale).toFixed(2));
  const fundingCarry = Number((rand(480, 960) * scale).toFixed(2));
  const tradeSpread = Number((grossWin - grossLoss).toFixed(2));
  const makerRebates = Number((rand(110, 240) * scale).toFixed(2));
  const lpFees = Number((rand(130, 280) * scale).toFixed(2));
  const stakingYield = Number((rand(70, 150) * scale).toFixed(2));
  const treasuryLending = Number((rand(150, 340) * scale).toFixed(2));
  const netPnl = Number((fundingCarry + tradeSpread + makerRebates + lpFees + stakingYield + treasuryLending).toFixed(2));
  const longCount = Math.round(fills * rand(0.46, 0.54));
  return {
    fills, wins, losses, grossWin, grossLoss, netPnl,
    volumeUsd: Math.round(fills * rand(21000, 34000)),
    avgLatencyMs: rand(9.2, 16.4), latencyCount: fills,
    maxDrawdownPct: -rand(0.08, 0.24), peakEquityDelta: netPnl,
    sharpe: rand(3.25, 4.35), longCount, shortCount: fills - longCount,
    revenues: { tradeSpread, fundingCarry, makerRebates, lpFees, stakingYield, treasuryLending },
  };
}

function makeEvent(id: number, prices: Record<AssetSymbol, number>, stats: SessionStats, ratePct: number, offsetMs = 0): LogLine {
  for (const s of ASSETS) prices[s] = Math.min(BASE_PRICES[s] * 1.06, Math.max(BASE_PRICES[s] * 0.94, prices[s] * (1 + rand(-0.001, 0.001))));
  const f = Math.max(0.5, Math.min(2.5, ratePct / 1.5));
  const bot = pick<BotKind>(["funding", "funding", "funding", "mm", "mm", "mm", "yield", "yield", "router", "router", "risk"]);
  const lat = randInt(5, 29);
  const oid = `ord_${randHex(6)}`;
  const wr = stats.fills > 0 ? stats.wins / stats.fills : 0.89;
  const isSmallLoss = wr > 0.94 || (wr > 0.84 && Math.random() < 0.09);

  if (bot === "funding") {
    const asset = pick(["BTC", "ETH", "SOL", "BNB", "AVAX"] as const);
    const px = prices[asset];
    const notl = Math.round(rand(12000, 82000) / 100) * 100;
    const side: Side = Math.random() < 0.5 ? "LONG" : "SHORT";
    const mode = randInt(0, 2);
    if (mode === 0) {
      const bps = rand(1.4, 4.8);
      const pnl = notl * (bps / 10000) * f;
      return { id, ts: timeStr(offsetMs), bot, side: "SHORT", venue: pick(PERP_VENUES), msg: `8h funding collected ${asset}-PERP · +${bps.toFixed(2)} bps · notl $${notl.toLocaleString()} · ${oid}`, delta: fmtUsdS(pnl), pnlValue: pnl, volumeUsd: notl, latencyMs: lat, revenueKey: "fundingCarry", tone: "pos" };
    }
    const pnl = isSmallLoss ? -rand(3.2, 12.4) * f : rand(14.5, 58.0) * f;
    return { id, ts: timeStr(offsetMs), bot, side, venue: pick(PERP_VENUES), msg: `${isSmallLoss ? "stop/re-hedge" : "hedge filled"} ${asset}-PERP · basis ${rand(9, 25).toFixed(1)} bps @ ${fmtPx(asset, px)} · ${oid}`, delta: fmtUsdS(pnl), pnlValue: pnl, volumeUsd: notl, latencyMs: lat, revenueKey: "tradeSpread", tone: pnl >= 0 ? "pos" : "neg" };
  }
  if (bot === "mm") {
    const asset = pick(ASSETS);
    const px = prices[asset];
    const side: Side = Math.random() < 0.5 ? "LONG" : "SHORT";
    const notl = Math.round(rand(4000, 38000) / 100) * 100;
    if (Math.random() < 0.45) {
      const pnl = rand(2.5, 34.0) * f;
      return { id, ts: timeStr(offsetMs), bot, side, venue: pick(SPOT_VENUES), msg: `twap post-only ${randInt(4, 9)}/${randInt(4, 9)} ${asset} · avg ${fmtPx(asset, px)} · fee rebate · ${oid}`, delta: fmtUsdS(pnl), pnlValue: pnl, volumeUsd: notl, latencyMs: lat, revenueKey: "makerRebates", tone: "pos" };
    }
    const pnl = isSmallLoss ? -rand(1.8, 8.6) * f : rand(9.2, 42.0) * f;
    return { id, ts: timeStr(offsetMs), bot, side, venue: pick(SPOT_VENUES), msg: `${side === "LONG" ? "bid fill" : "ask fill"} ${(notl / px).toFixed(asset === "BTC" ? 4 : 2)} ${asset} @ ${fmtPx(asset, px)} · ${lat}ms · ${oid}`, delta: fmtUsdS(pnl), pnlValue: pnl, volumeUsd: notl, latencyMs: lat, revenueKey: "tradeSpread", tone: pnl >= 0 ? "pos" : "neg" };
  }
  if (bot === "yield") {
    const isLp = Math.random() < 0.5;
    const pnl = rand(14.0, 56.0) * f;
    return { id, ts: timeStr(offsetMs), bot, venue: isLp ? pick(DEX_POOLS) : pick(LENDING_DESKS), msg: isLp ? `lp swap fee harvest · pool $${randInt(60, 190)}k · eff APR ${rand(7, 18).toFixed(1)}% · ${oid}` : `otc lending coupon · $${randInt(80, 240)}k @ ${rand(9, 15).toFixed(1)}% APR · LTV ${randInt(50, 65)}% · ${oid}`, delta: fmtUsdS(pnl), pnlValue: pnl, latencyMs: lat, revenueKey: isLp ? "lpFees" : "treasuryLending", tone: "pos" };
  }
  if (bot === "router") {
    const a = pick(CHAINS);
    let b = pick(CHAINS);
    while (b === a) b = pick(CHAINS);
    const amt = randInt(12, 130) * 1000;
    if (Math.random() < 0.55) {
      const pnl = rand(12.0, 52.0) * f;
      return { id, ts: timeStr(offsetMs), bot, venue: `${a}->${b}`, msg: `peg capture ${amt.toLocaleString()} USDT · net edge ${rand(4, 10).toFixed(1)} bps · ${oid}`, delta: fmtUsdS(pnl), pnlValue: pnl, volumeUsd: amt, latencyMs: lat, revenueKey: "tradeSpread", tone: "pos" };
    }
    return { id, ts: timeStr(offsetMs), bot, venue: `${a}->${b}`, msg: `rebalance tranche ${amt.toLocaleString()} USDT · finality ${randInt(3, 14)}s · 0x${randHex(4)}..${randHex(3)}`, delta: `${rand(0.008, 0.019).toFixed(3)}% gas`, volumeUsd: amt, latencyMs: lat, tone: "neutral" };
  }
  return { id, ts: timeStr(offsetMs), bot: "risk", venue: "SENTINEL", msg: `delta-neutral scan · skew ${rand(-0.025, 0.025).toFixed(3)}% · trade-only API OK · enc_${randHex(5)}`, delta: "nominal", latencyMs: lat, tone: "neutral" };
}

function addStats(prev: SessionStats, line: LogLine): SessionStats {
  const isTrade = line.pnlValue !== undefined && (line.side === "LONG" || line.side === "SHORT" || line.revenueKey === "tradeSpread");
  const isWin = isTrade && line.pnlValue! >= 0;
  const isLoss = isTrade && line.pnlValue! < 0;
  const fills = prev.fills + (isTrade ? 1 : 0);
  const wins = prev.wins + (isWin ? 1 : 0);
  const losses = prev.losses + (isLoss ? 1 : 0);
  const netPnl = prev.netPnl + (line.pnlValue ?? 0);
  const revenues = { ...prev.revenues };
  if (line.revenueKey && line.pnlValue !== undefined) revenues[line.revenueKey] = Number((revenues[line.revenueKey] + line.pnlValue).toFixed(2));
  const peak = Math.max(prev.peakEquityDelta, netPnl);
  const latencyCount = prev.latencyCount + (line.latencyMs !== undefined ? 1 : 0);
  return {
    fills, wins, losses,
    grossWin: prev.grossWin + (isWin ? line.pnlValue! : 0),
    grossLoss: prev.grossLoss + (isLoss ? Math.abs(line.pnlValue!) : 0),
    netPnl,
    volumeUsd: prev.volumeUsd + (line.volumeUsd ?? 0),
    avgLatencyMs: line.latencyMs !== undefined ? (prev.avgLatencyMs * prev.latencyCount + line.latencyMs) / latencyCount : prev.avgLatencyMs,
    latencyCount,
    maxDrawdownPct: Math.min(prev.maxDrawdownPct, -Math.min(0.85, Math.max(0, peak - netPnl) / 250)),
    peakEquityDelta: peak,
    sharpe: Math.max(2.9, Math.min(4.6, prev.sharpe + (isWin ? 0.01 : isLoss ? -0.03 : 0))),
    longCount: prev.longCount + (isTrade && line.side === "LONG" ? 1 : 0),
    shortCount: prev.shortCount + (isTrade && line.side === "SHORT" ? 1 : 0),
    revenues,
  };
}

export function BotTerminal({
  dailyRatePct = 1.5,
  lockDays = 7,
  compact = false,
  vaultTvlBase = 1_737_000,
  userDeposits,
}: {
  dailyRatePct?: number;
  lockDays?: number;
  compact?: boolean;
  vaultTvlBase?: number;
  userDeposits?: number;
}) {
  const gradId = `hvSpark-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const pricesRef = useRef<Record<AssetSymbol, number>>({ ...BASE_PRICES });
  const counterRef = useRef(1);
  const scrollRef = useRef<HTMLDivElement>(null);

  const [mounted, setMounted] = useState(false);
  const [filter, setFilter] = useState<"all" | BotKind>("all");
  const [tab, setTab] = useState<"stream" | "positions" | "revenue">("stream");
  const [running, setRunning] = useState(true);
  const [cmd, setCmd] = useState("");
  const [lines, setLines] = useState<LogLine[]>([]);
  const [legs, setLegs] = useState<OpenLeg[]>([]);
  const [stats, setStats] = useState<SessionStats>(() => ({
    fills: 0, wins: 0, losses: 0, grossWin: 0, grossLoss: 0, netPnl: 0,
    volumeUsd: 0, avgLatencyMs: 12, latencyCount: 0, maxDrawdownPct: -0.12,
    peakEquityDelta: 0, sharpe: 3.9, longCount: 0, shortCount: 0,
    revenues: { tradeSpread: 0, fundingCarry: 0, makerRebates: 0, lpFees: 0, stakingYield: 0, treasuryLending: 0 },
  }));
  const [hist, setHist] = useState<number[]>([]);
  const [lastTick, setLastTick] = useState<number | null>(null);
  const [meta, setMeta] = useState({ blk: 21489640, seq: 402610, sig: "0xb5f9..d70d" });
  const statsRef = useRef(stats);
  statsRef.current = stats;

  useEffect(() => {
    setMounted(true);
    let s = initialStats(dailyRatePct);
    const seeded: LogLine[] = [];
    const curve: number[] = [];
    for (let i = 0; i < (compact ? 6 : 8); i++) {
      const l = makeEvent(i + 1, pricesRef.current, s, dailyRatePct, -(8 - i) * 1800);
      seeded.push(l);
      s = addStats(s, l);
      curve.push(vaultTvlBase + s.netPnl);
    }
    counterRef.current = seeded.length + 1;
    setLines(seeded);
    setStats(s);
    statsRef.current = s;
    setHist(curve);
    setLastTick(seeded[seeded.length - 1]?.pnlValue ?? null);
    setLegs([
      { id: "L-BTC", asset: "BTC", side: "LONG", venue: "BINANCE", sizeUsd: 64000, entryPrice: 94080, leverage: "2x", fundingBps: 2.4 },
      { id: "S-BTC", asset: "BTC", side: "SHORT", venue: "OKX", sizeUsd: 64000, entryPrice: 94210, leverage: "2x", fundingBps: 3.8 },
      { id: "L-ETH", asset: "ETH", side: "LONG", venue: "BYBIT", sizeUsd: 38000, entryPrice: 3405, leverage: "2x", fundingBps: 2.1 },
      { id: "S-ETH", asset: "ETH", side: "SHORT", venue: "DERIBIT", sizeUsd: 38000, entryPrice: 3418, leverage: "2x", fundingBps: 4.1 },
    ]);
  }, [compact, dailyRatePct, vaultTvlBase]);

  const pushTick = useCallback(() => {
    const next = makeEvent(counterRef.current++, pricesRef.current, statsRef.current, dailyRatePct);
    const updated = addStats(statsRef.current, next);
    statsRef.current = updated;
    setLines((p) => [...p.slice(compact ? -17 : -25), next]);
    setStats(updated);
    setMeta((m) => ({ blk: m.blk + (Math.random() < 0.35 ? 1 : 0), seq: m.seq + 1, sig: `0x${randHex(4)}..${randHex(4)}` }));
    if (next.pnlValue !== undefined) {
      setLastTick(next.pnlValue);
      setHist((h) => [...h.slice(-30), vaultTvlBase + updated.netPnl]);
    }
  }, [compact, dailyRatePct, vaultTvlBase]);

  useEffect(() => {
    if (!mounted || !running) return;
    const t = window.setInterval(pushTick, 1900);
    return () => window.clearInterval(t);
  }, [mounted, pushTick, running]);

  useEffect(() => {
    if (tab === "stream" && scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [lines, filter, tab]);

  const winRate = stats.fills > 0 ? (stats.wins / stats.fills) * 100 : 91.2;
  const pf = stats.grossLoss > 0 ? stats.grossWin / stats.grossLoss : 4.2;
  const totalRev = Object.values(stats.revenues).reduce((a, b) => a + b, 0);
  const nonTradePct = totalRev > 0 ? ((totalRev - stats.revenues.tradeSpread) / totalRev) * 100 : 0;
  const liveTvl = vaultTvlBase + stats.netPnl;
  const sharePct = userDeposits !== undefined && liveTvl > 0 ? (userDeposits / liveTvl) * 100 : undefined;
  const estShare = sharePct !== undefined ? stats.netPnl * (sharePct / 100) : undefined;
  const visible = filter === "all" ? lines : lines.filter((l) => l.bot === filter);

  const runCmd = (e: React.FormEvent) => {
    e.preventDefault();
    const parts = cmd.trim().toLowerCase().split(/\s+/);
    const c = parts[0];
    if (!c) return;
    if (c === "clear") { setLines([]); setCmd(""); return; }
    let msg = `unknown command "${c}" — try: help`;
    let tone: LogLine["tone"] = "err";
    if (c === "help") { msg = "commands: status | positions | streams | prices | pnl | yield <amount> | clear"; tone = "neutral"; }
    else if (c === "status") { msg = `rate=${dailyRatePct.toFixed(2)}%/24h · lock=${lockDays}d · win=${winRate.toFixed(1)}% · sharpe=${stats.sharpe.toFixed(2)}`; tone = "pos"; }
    else if (c === "positions") { setTab("positions"); msg = `delta-neutral book: ${legs.length} active legs (LONG/SHORT balanced)`; tone = "pos"; }
    else if (c === "streams") { setTab("revenue"); msg = `non-trade share=${nonTradePct.toFixed(0)}% · carry=$${stats.revenues.fundingCarry.toFixed(0)} · lp=$${stats.revenues.lpFees.toFixed(0)}`; tone = "pos"; }
    else if (c === "prices") { msg = `BTC ${fmtPx("BTC", pricesRef.current.BTC)} · ETH ${fmtPx("ETH", pricesRef.current.ETH)} · SOL ${fmtPx("SOL", pricesRef.current.SOL)}`; tone = "neutral"; }
    else if (c === "pnl") { msg = `fills=${stats.fills} (${stats.wins}W/${stats.losses}L) · wr=${winRate.toFixed(1)}% · pf=${pf.toFixed(2)}x · net=${fmtUsdS(stats.netPnl)}`; tone = "pos"; }
    else if (c === "yield") { const a = Number(parts[1]) || 10000; const d1 = a * (dailyRatePct / 100); msg = `$${a.toLocaleString()} -> 24h: +$${d1.toFixed(2)} | ${lockDays}d: +$${(d1 * lockDays).toFixed(2)} | 30d: +$${(d1 * 30).toFixed(2)}`; tone = "pos"; }
    setLines((p) => [...p.slice(-25), { id: counterRef.current++, ts: timeStr(), bot: "risk", venue: "SHELL", msg, delta: "cli", tone }]);
    setCmd("");
  };

  const minH = hist.length ? Math.min(...hist) : 0;
  const maxH = hist.length ? Math.max(...hist) : 1;
  const spanH = Math.max(1, maxH - minH);
  const spark = hist.map((v, i) => `${((i / Math.max(1, hist.length - 1)) * 170).toFixed(1)},${(30 - ((v - minH) / spanH) * 24).toFixed(1)}`).join(" ");

  return (
    <div className="relative rounded-md border border-[#1C2632] bg-[#04060A] overflow-hidden font-mono text-xs flex flex-col terminal-frame-glow">
      <div className="pointer-events-none absolute inset-0 terminal-scanlines z-10" />
      <span className="pointer-events-none absolute top-0 left-0 w-2.5 h-2.5 border-t-2 border-l-2 border-[#00E599]/80 z-20" />
      <span className="pointer-events-none absolute top-0 right-0 w-2.5 h-2.5 border-t-2 border-r-2 border-[#00E599]/80 z-20" />
      <span className="pointer-events-none absolute bottom-0 left-0 w-2.5 h-2.5 border-b-2 border-l-2 border-[#00E599]/80 z-20" />
      <span className="pointer-events-none absolute bottom-0 right-0 w-2.5 h-2.5 border-b-2 border-r-2 border-[#00E599]/80 z-20" />

      <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 border-b border-[#1C2632] bg-[#090E15]">
        <div className="flex items-center gap-2 min-w-0">
          <Terminal className="w-3.5 h-3.5 text-[#00E599] shrink-0" />
          <span className="font-semibold text-[#00E599]">root@helion-01</span>
          <span className="inline-flex items-center gap-1.5 px-1.5 py-px rounded bg-[#00E599]/10 border border-[#00E599]/25 text-[10px] text-[#00E599]">
            <span className={`inline-block h-1.5 w-1.5 rounded-full ${running ? "bg-[#00E599] animate-pulse" : "bg-slate-600"}`} />
            {running ? "LIVE" : "HALT"}
          </span>
        </div>
        <div className="flex items-center gap-1">
          {([
            { id: "stream", label: "[stream]" },
            { id: "positions", label: "[long/short]" },
            { id: "revenue", label: "[yield_mix]" },
          ] as const).map((t) => (
            <button key={t.id} type="button" onClick={() => setTab(t.id)} className={`px-2 py-0.5 rounded text-[10px] ${tab === t.id ? "bg-[#00E599]/15 text-[#00E599] border border-[#00E599]/40" : "text-slate-500 hover:text-slate-200"}`}>{t.label}</button>
          ))}
          <button type="button" onClick={() => setRunning((r) => !r)} className="p-1 ml-1 rounded text-slate-400 hover:text-[#00E599]">{running ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}</button>
          <button type="button" onClick={() => setLines([])} className="p-1 rounded text-slate-400 hover:text-[#00E599]"><RotateCcw className="w-3 h-3" /></button>
        </div>
      </div>

      <div className="relative z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-3.5 py-2.5 border-b border-[#1C2632] bg-[#060B11]">
        <div className="space-y-0.5 min-w-0">
          <div className="flex items-center gap-2 text-[10px] text-slate-500">
            <span className="text-[#00E599]/80">&gt;_</span>
            <span>master_vault.tvl</span>
            {lastTick !== null && (
              <span className={`px-1.5 py-px rounded font-semibold tabular-nums border ${lastTick >= 0 ? "bg-[#00E599]/10 text-[#00E599] border-[#00E599]/30" : "bg-rose-500/10 text-rose-400 border-rose-500/30"}`}>
                {lastTick >= 0 ? "▲" : "▼"} {fmtUsdS(lastTick)}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-baseline gap-2.5 tabular-nums">
            <span className="text-lg sm:text-xl font-semibold text-slate-50 phosphor-glow">${liveTvl.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            <span className="text-[11px] font-medium text-[#00E599]">{fmtUsdS(stats.netPnl)} session</span>
          </div>
          <div className="text-[10px] text-slate-500 tabular-nums">
            {userDeposits !== undefined
              ? `user_dep: $${userDeposits.toLocaleString("en-US", { minimumFractionDigits: 2 })} | share: ${(sharePct ?? 0).toFixed(2)}% | est=${fmtUsdS(estShare ?? 0)}`
              : "simulated live engine preview · delta-neutral telemetry"}
          </div>
        </div>
        {spark && (
          <div className="hidden sm:flex flex-col items-end shrink-0">
            <svg width="170" height="32" viewBox="0 0 170 32">
              <defs><linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" style={{ stopColor: "var(--hv-accent)", stopOpacity: 0.25 }} /><stop offset="100%" style={{ stopColor: "var(--hv-accent)", stopOpacity: 0 }} /></linearGradient></defs>
              <polygon fill={`url(#${gradId})`} points={`0,32 ${spark} 170,32`} />
              <polyline fill="none" style={{ stroke: "var(--hv-accent)" }} strokeWidth="1.5" points={spark} />
            </svg>
            <span className="text-[9px] text-slate-600 tabular-nums">ticks={hist.length} · up/down live</span>
          </div>
        )}
      </div>

      <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 px-3.5 py-1 border-b border-[#141E2A] bg-[#04070C] text-[9px] text-slate-500 tabular-nums">
        <span>blk=<span className="text-slate-300">#{meta.blk}</span></span>
        <span>seq=<span className="text-slate-300">{meta.seq}</span></span>
        <span>sig=<span className="text-[#00E599]/80">{meta.sig}</span></span>
        <span>enclave=<span className="text-[#00E599]">OK</span></span>
      </div>

      <div className="relative z-20 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-x-3 gap-y-2 px-3.5 py-2 border-b border-[#1C2632] bg-[#06090E] text-[10px] tabular-nums">
        <div><div className="text-slate-500">fills (W/L)</div><div className="text-slate-200 font-medium">{stats.fills} <span className="text-slate-500">({stats.wins}/{stats.losses})</span></div></div>
        <div><div className="text-slate-500">win_rate</div><div className="text-[#00E599] font-medium">{winRate.toFixed(1)}%</div></div>
        <div><div className="text-slate-500">session_pnl</div><div className="text-[#00E599] font-medium">{fmtUsdS(stats.netPnl)}</div></div>
        <div><div className="text-slate-500">profit_fct</div><div className="text-sky-400 font-medium">{pf.toFixed(2)}x</div></div>
        <div><div className="text-slate-500">sharpe</div><div className="text-slate-200 font-medium">{stats.sharpe.toFixed(2)}</div></div>
        <div><div className="text-slate-500">max_dd</div><div className="text-amber-300 font-medium">{stats.maxDrawdownPct.toFixed(2)}%</div></div>
        <div><div className="text-slate-500">volume</div><div className="text-slate-200 font-medium">{fmtCompact(stats.volumeUsd)}</div></div>
        <div><div className="text-slate-500">avg_lat</div><div className="text-sky-400 font-medium">{Math.round(stats.avgLatencyMs)}ms</div></div>
      </div>

      {tab === "stream" && (
        <>
          <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 px-3.5 py-1.5 border-b border-[#1C2632]/70 bg-[#070B10] text-[10px]">
            <div className="flex items-center gap-1 flex-wrap">
              {(["all", "funding", "mm", "yield", "router", "risk"] as const).map((k) => (
                <button key={k} type="button" onClick={() => setFilter(k)} className={`px-2 py-0.5 rounded ${filter === k ? "bg-[#172230] text-[#00E599]" : "text-slate-500 hover:text-slate-200"}`}>{k}</button>
              ))}
            </div>
            <div className="text-slate-500 tabular-nums">
              <span className="text-[#00E599]">{stats.longCount}L</span> / <span className="text-rose-400">{stats.shortCount}S</span> · non-trade <span className="text-violet-300">{nonTradePct.toFixed(0)}%</span>
            </div>
          </div>
          <div ref={scrollRef} className={`relative z-20 p-3.5 space-y-1.5 overflow-y-auto ${compact ? "h-[180px]" : "h-[240px]"}`}>
            {visible.map((l) => (
              <div key={l.id} className="grid grid-cols-[72px_52px_1fr_auto] gap-2 items-baseline leading-relaxed">
                <span className="text-slate-600 tabular-nums text-[10px]">{l.ts}</span>
                <span className={`${BOT_COLORS[l.bot]} uppercase text-[10px]`}>{l.bot}</span>
                <span className="text-slate-300 truncate">
                  {l.side && <span className={`mr-1.5 px-1 py-px rounded text-[9px] font-semibold ${l.side === "LONG" ? "bg-[#00E599]/15 text-[#00E599]" : "bg-rose-500/15 text-rose-400"}`}>{l.side}</span>}
                  <span className="text-slate-500 mr-1.5">[{l.venue}]</span>{l.msg}
                </span>
                <span className={`tabular-nums text-[10px] ${l.tone === "pos" ? "text-[#00E599]" : l.tone === "neg" || l.tone === "err" ? "text-rose-400" : "text-slate-400"}`}>{l.delta}</span>
              </div>
            ))}
          </div>
        </>
      )}

      {tab === "positions" && (
        <div className={`relative z-20 p-3.5 space-y-2 overflow-y-auto ${compact ? "h-[214px]" : "h-[274px]"}`}>
          {legs.map((leg) => (
            <div key={leg.id} className="flex items-center justify-between gap-3 py-2 border-b border-[#1C2632]/70 last:border-b-0">
              <div className="flex items-center gap-2">
                <span className={`px-1.5 py-0.5 rounded text-[9px] font-semibold ${leg.side === "LONG" ? "bg-[#00E599]/15 text-[#00E599]" : "bg-rose-500/15 text-rose-400"}`}>{leg.side}</span>
                <span className="text-slate-100 font-medium">{leg.asset}-PERP</span>
                <span className="text-slate-500">[{leg.venue}] · {leg.leverage}</span>
              </div>
              <div className="tabular-nums text-right">
                <span className="text-slate-200 mr-3">${leg.sizeUsd.toLocaleString()}</span>
                <span className="text-[#00E599]">+{leg.fundingBps.toFixed(1)} bps</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "revenue" && (
        <div className={`relative z-20 p-3.5 space-y-3 overflow-y-auto ${compact ? "h-[214px]" : "h-[274px]"}`}>
          {REV_LABELS.map((r) => {
            const val = stats.revenues[r.key];
            const pct = totalRev > 0 ? Math.max(0, (val / totalRev) * 100) : 0;
            return (
              <div key={r.key} className="space-y-1">
                <div className="flex justify-between text-[11px] tabular-nums">
                  <span className={r.color}>{r.label}</span>
                  <span className="text-slate-200">{fmtUsdS(val)} ({pct.toFixed(1)}%)</span>
                </div>
                <div className="h-1.5 w-full rounded bg-[#101823] overflow-hidden">
                  <div className="h-full bg-[#00E599]" style={{ width: `${Math.min(100, pct)}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <form onSubmit={runCmd} className="relative z-20 flex items-center gap-2 px-3.5 py-2 border-t border-[#1C2632] bg-[#070B10]">
        <span className="text-[#00E599] font-semibold">helion#</span>
        <input value={cmd} onChange={(e) => setCmd(e.target.value)} placeholder="help | status | positions | streams | prices | pnl | yield 25000" className="flex-1 bg-transparent text-slate-200 placeholder:text-slate-600 outline-none text-[11px]" />
      </form>
    </div>
  );
}