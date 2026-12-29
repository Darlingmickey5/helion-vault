"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  BarChart3,
  Check,
  Copy,
  CreditCard,
  Download,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { EverythingOverview } from "@/src/components/EverythingOverview";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BotTerminal } from "@/src/components/BotTerminal";
import { QrCode } from "@/src/components/QrCode";
import { ThemeSwitcher } from "@/src/components/ThemeSwitcher";
import { LanguageSwitcher } from "@/src/components/LanguageSwitcher";
import { useLanguage } from "@/src/context/LanguageContext";
import {
  formatCountdown,
  formatCurrency,
  formatDateTime,
  railDisplayName,
} from "@/src/lib/format";

type ViewKey =
  | "overview"
  | "deposit"
  | "withdraw"
  | "transactions"
  | "analytics"
  | "affiliates"
  | "security"
  | "admin";

type UsdtChain = "TRC20" | "ERC20" | "BEP20" | "ARB" | "POLYGON" | "SOL";
const CHAINS: UsdtChain[] = ["TRC20", "ERC20", "BEP20", "ARB", "POLYGON", "SOL"];

interface VaultState {
  user: {
    id: string;
    fullName: string | null;
    email: string;
    role: "INVESTOR" | "ADMIN";
    status: "PENDING" | "ACTIVE" | "SUSPENDED";
  };
  referralCode: string;
  twoFactorEnabled: boolean;
  backupCodesCount: number;
  availableBalance: number;
  activePrincipal: number;
  totalRewardsClaimed: number;
  pendingDepositsTotal: number;
  waitingToClaim: number;
  readyToClaimCount: number;
  lockedCount: number;
  unlockedCount: number;
  earliestUnlockAt: string | null;
  capitalByRail: { rail: string; amount: number; pct: number }[];
  checklist: { funded: boolean; claimed: boolean; twoFactor: boolean };
  dailyRate: number;
  receivingAddresses: Record<string, string>;
  affiliateStats: {
    totalEarned: number;
    tier1Count: number;
    tier2Count: number;
    tier3Count: number;
    totalMembers: number;
  };
  affiliates: {
    id: string;
    name: string;
    email: string;
    tier: number;
    status: string;
    joinedAt: string;
    activePrincipal: number;
    commissionGenerated: number;
  }[];
  commissions: {
    id: string;
    tier: number;
    sourceType: string;
    sourceName: string;
    baseAmount: number;
    commissionAmount: number;
    rate: number;
    reference: string;
    createdAt: string;
  }[];
  whitelistedAddresses: {
    id: string;
    label: string;
    network: string;
    address: string;
    createdAt: string;
  }[];
  auditLogs: {
    id: string;
    category: string;
    event: string;
    detail: string;
    createdAt: string;
  }[];
  defaultPlan: {
    id: string;
    name: string;
    lockDays: number;
    claimIntervalHours: number;
  };
  investments: {
    id: string;
    planName: string;
    assetCode: string;
    rail?: string;
    principalAmount: number;
    accruedProfit?: number;
    claimReady?: boolean;
    nextClaimAt?: string | null;
    isUnlocked?: boolean;
    status: string;
    lockDays: number;
    claimIntervalHours: number;
    startedAt: string | null;
    unlockAt: string | null;
    createdAt: string;
  }[];
  deposits: {
    id: string;
    amount: number;
    paymentMethod: string;
    status: string;
    network: string | null;
    transactionHash: string | null;
    receivingAddress: string | null;
    externalReference: string | null;
    createdAt: string;
  }[];
  withdrawals: {
    id: string;
    amount: number;
    paymentMethod: string;
    network: string | null;
    destination: string;
    status: string;
    adminNote: string | null;
    requestedAt: string;
  }[];
  transactions: {
    id: string;
    type: string;
    reference: string | null;
    description: string | null;
    createdAt: string;
    amount: number;
    direction: string;
    assetCode: string;
  }[];
  adminData: null | {
    summary: {
      totalUsers: number;
      activeUsers: number;
      totalConfirmedDepositsUsd: number;
      totalActivePrincipalUsd: number;
      pendingDepositsCount: number;
      pendingDepositsUsd: number;
      pendingWithdrawalsCount: number;
      pendingWithdrawalsUsd: number;
    };
    users: {
      id: string;
      fullName: string;
      email: string;
      role: string;
      status: string;
      referralCode: string | null;
      createdAt: string;
      activePrincipal: number;
      confirmedDeposits: number;
    }[];
    pendingDeposits: {
      id: string;
      userName: string;
      userEmail: string;
      amount: number;
      paymentMethod: string;
      network: string | null;
      status: string;
      externalReference: string | null;
      createdAt: string;
    }[];
    pendingWithdrawals: {
      id: string;
      userName: string;
      userEmail: string;
      amount: number;
      paymentMethod: string;
      network: string | null;
      destination: string;
      status: string;
      requestedAt: string;
    }[];
  };
}

function statusTone(status: string): string {
  switch (status) {
    case "CONFIRMED":
    case "ACTIVE":
    case "PAID":
    case "MATURED":
    case "CLAIMED":
      return "text-[#00E599] border-[#00E599]/30 bg-[#00E599]/10";
    case "REJECTED":
    case "FAILED":
    case "SUSPENDED":
    case "CANCELLED":
      return "text-rose-400 border-rose-500/30 bg-rose-500/10";
    default:
      return "text-amber-300 border-amber-400/30 bg-amber-400/10";
  }
}

export default function DashboardPage() {
  const router = useRouter();
  const { lang } = useLanguage();
  const es = lang === "es";

  const [data, setData] = useState<VaultState | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeView, setActiveView] = useState<ViewKey>("overview");
  const [mobileNav, setMobileNav] = useState(false);
  const [toast, setToast] = useState<{ kind: "ok" | "err"; msg: string } | null>(null);
  const [nowMs, setNowMs] = useState(0);
  const [origin, setOrigin] = useState("");
  const [equityRange, setEquityRange] = useState<7 | 30 | 90>(30);
  const [posFilter, setPosFilter] = useState<"ALL" | "CLAIMABLE" | "LOCKED" | "UNLOCKED">("ALL");

  // Deposit / Invest / Withdraw
  const [investAmt, setInvestAmt] = useState("");
  const [depTab, setDepTab] = useState<"CRYPTO" | "BANK_TRANSFER" | "CARD">("CRYPTO");
  const [depChain, setDepChain] = useState<UsdtChain>("TRC20");
  const [depAmt, setDepAmt] = useState("");
  const [depHash, setDepHash] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [wdrMethod, setWdrMethod] = useState<"CRYPTO" | "BANK_TRANSFER" | "CARD">("CRYPTO");
  const [wdrChain, setWdrChain] = useState<UsdtChain>("TRC20");
  const [wdrAmt, setWdrAmt] = useState("");
  const [wdrDest, setWdrDest] = useState("");
  const [wdrTotp, setWdrTotp] = useState("");

  // Security & 2FA
  const [setup2FA, setSetup2FA] = useState<{ secret: string; otpauthUri: string } | null>(null);
  const [totpInput, setTotpInput] = useState("");
  const [disableCode, setDisableCode] = useState("");
  const [newBackupCodes, setNewBackupCodes] = useState<string[] | null>(null);
  const [wlLabel, setWlLabel] = useState("");
  const [wlNet, setWlNet] = useState<UsdtChain>("TRC20");
  const [wlAddr, setWlAddr] = useState("");

  const [txFilter, setTxFilter] = useState("ALL");
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const notify = useCallback((kind: "ok" | "err", msg: string) => {
    setToast({ kind, msg });
    window.setTimeout(() => setToast(null), 4500);
  }, []);

  const loadState = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      else setRefreshing(true);
      try {
        const res = await fetch("/api/vault/state", { cache: "no-store" });
        if (res.status === 401) {
          router.replace("/login");
          return;
        }
        const json = await res.json();
        if (!res.ok) {
          notify("err", json.error || "Unable to load vault state.");
          return;
        }
        setData(json);
      } catch {
        notify("err", "Network error loading dashboard.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [notify, router]
  );

  useEffect(() => {
    setOrigin(window.location.origin);
    setNowMs(Date.now());
    loadState(false);
    const t = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [loadState]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
  };

  const handleCopy = async (text: string, key: string, msg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      notify("ok", msg);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      notify("err", "Copy failed.");
    }
  };

  const submitDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyKey("deposit");
    try {
      const res = await fetch("/api/deposits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: Number(depAmt),
          paymentMethod: depTab,
          network: depTab === "CRYPTO" ? depChain : undefined,
          transactionHash: depHash.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) return notify("err", json.error || "Deposit failed.");
      notify("ok", `${json.message} Ref: ${json.deposit.externalReference}`);
      setDepAmt("");
      setDepHash("");
      await loadState(true);
    } finally {
      setBusyKey(null);
    }
  };

  const submitInvest = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyKey("invest");
    try {
      const res = await fetch("/api/investments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: Number(investAmt) }),
      });
      const json = await res.json();
      if (!res.ok) return notify("err", json.error || "Allocation failed.");
      notify("ok", json.message);
      setInvestAmt("");
      await loadState(true);
    } finally {
      setBusyKey(null);
    }
  };

  const submitWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyKey("withdraw");
    try {
      const res = await fetch("/api/withdrawals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: Number(wdrAmt),
          paymentMethod: wdrMethod,
          network: wdrMethod === "CRYPTO" ? wdrChain : undefined,
          destination: wdrDest.trim(),
          totpCode: wdrTotp.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) return notify("err", json.error || "Withdrawal failed.");
      notify("ok", json.message);
      setWdrAmt("");
      setWdrDest("");
      setWdrTotp("");
      await loadState(true);
    } finally {
      setBusyKey(null);
    }
  };

  const handleClaim = async () => {
    setBusyKey("claim");
    try {
      const res = await fetch("/api/rewards/claim", { method: "POST" });
      const json = await res.json();
      if (!res.ok) return notify("err", json.error || "Claim not ready yet.");
      notify("ok", json.message);
      await loadState(true);
    } finally {
      setBusyKey(null);
    }
  };

  const handleUnlock = async (id: string) => {
    setBusyKey(`unlock-${id}`);
    try {
      const res = await fetch(`/api/investments/${id}/unlock`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) return notify("err", json.error || "Unable to unlock yet.");
      notify("ok", json.message);
      await loadState(true);
    } finally {
      setBusyKey(null);
    }
  };

  const start2FASetup = async () => {
    setBusyKey("2fa-setup");
    try {
      const res = await fetch("/api/security/2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "setup" }),
      });
      const json = await res.json();
      if (!res.ok) return notify("err", json.error || "Could not start 2FA setup.");
      setSetup2FA({ secret: json.secret, otpauthUri: json.otpauthUri });
      setNewBackupCodes(null);
    } finally {
      setBusyKey(null);
    }
  };

  const enable2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyKey("2fa-enable");
    try {
      const res = await fetch("/api/security/2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "enable", code: totpInput }),
      });
      const json = await res.json();
      if (!res.ok) return notify("err", json.error || "Invalid code.");
      notify("ok", json.message);
      setNewBackupCodes(json.backupCodes);
      setSetup2FA(null);
      setTotpInput("");
      await loadState(true);
    } finally {
      setBusyKey(null);
    }
  };

  const disable2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyKey("2fa-disable");
    try {
      const res = await fetch("/api/security/2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "disable", code: disableCode }),
      });
      const json = await res.json();
      if (!res.ok) return notify("err", json.error || "Invalid code.");
      notify("ok", json.message);
      setDisableCode("");
      setNewBackupCodes(null);
      await loadState(true);
    } finally {
      setBusyKey(null);
    }
  };

  const addWhitelist = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyKey("wl-add");
    try {
      const res = await fetch("/api/security/whitelist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: wlLabel, network: wlNet, address: wlAddr }),
      });
      const json = await res.json();
      if (!res.ok) return notify("err", json.error || "Failed to add address.");
      notify("ok", json.message);
      setWlLabel("");
      setWlAddr("");
      await loadState(true);
    } finally {
      setBusyKey(null);
    }
  };

  const removeWhitelist = async (id: string) => {
    setBusyKey(`wl-del-${id}`);
    try {
      const res = await fetch(`/api/security/whitelist?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) return notify("err", json.error || "Failed to remove.");
      notify("ok", json.message);
      await loadState(true);
    } finally {
      setBusyKey(null);
    }
  };

  const adminDepositDecision = async (id: string, decision: "CONFIRMED" | "REJECTED") => {
    setBusyKey(`adep-${id}`);
    try {
      const res = await fetch(`/api/admin/deposits/${id}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      });
      const json = await res.json();
      if (!res.ok) return notify("err", json.error || "Action failed.");
      notify("ok", json.message);
      await loadState(true);
    } finally {
      setBusyKey(null);
    }
  };

  const adminWithdrawalDecision = async (id: string, decision: "PAID" | "REJECTED") => {
    setBusyKey(`awdr-${id}`);
    try {
      const res = await fetch(`/api/admin/withdrawals/${id}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      });
      const json = await res.json();
      if (!res.ok) return notify("err", json.error || "Action failed.");
      notify("ok", json.message);
      await loadState(true);
    } finally {
      setBusyKey(null);
    }
  };

  const adminSetUserStatus = async (id: string, status: "ACTIVE" | "SUSPENDED") => {
    setBusyKey(`ausr-${id}`);
    try {
      const res = await fetch(`/api/admin/users/${id}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (!res.ok) return notify("err", json.error || "Update failed.");
      notify("ok", json.message);
      await loadState(true);
    } finally {
      setBusyKey(null);
    }
  };

  const exportCsv = () => {
    if (!data) return;
    const esc = (v: string | number) => {
      const raw = String(v);
      const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
      return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
    };
    const rows = [
      ["Date", "Type", "Direction", "Amount", "Asset", "Reference", "Description"].join(","),
      ...data.transactions.map((t) =>
        [t.createdAt, t.type, t.direction, t.amount.toFixed(2), t.assetCode, t.reference ?? "", t.description ?? ""]
          .map(esc)
          .join(",")
      ),
    ];
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "helion-vault-ledger.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center font-mono text-xs text-slate-400">
        {es ? "Cargando libro contable..." : "Loading Helion Vault ledger..."}
      </div>
    );
  }

  const isAdmin = data.user.role === "ADMIN";
  const pendingAdminCount =
    (data.adminData?.pendingDeposits.length ?? 0) +
    (data.adminData?.pendingWithdrawals.length ?? 0);

  const navLabels: Record<ViewKey, string> = {
    overview: es ? "Resumen" : "Overview",
    deposit: es ? "Depositar" : "Deposit",
    withdraw: es ? "Retirar" : "Withdraw",
    transactions: es ? "Transacciones" : "Transactions",
    analytics: es ? "Analítica" : "Analytics",
    affiliates: es ? "Referidos" : "Affiliates",
    security: es ? "Seguridad y 2FA" : "Security & 2FA",
    admin: es ? "Panel Admin" : "Admin Console",
  };

  const navItems: { key: ViewKey; label: string; icon: React.ElementType; badge?: number }[] = [
    { key: "overview", label: navLabels.overview, icon: LayoutDashboard },
    { key: "deposit", label: navLabels.deposit, icon: ArrowDownLeft },
    { key: "withdraw", label: navLabels.withdraw, icon: ArrowUpRight },
    { key: "transactions", label: navLabels.transactions, icon: ArrowLeftRight },
    { key: "analytics", label: navLabels.analytics, icon: BarChart3 },
    { key: "affiliates", label: navLabels.affiliates, icon: Users },
    { key: "security", label: navLabels.security, icon: ShieldCheck },
    ...(isAdmin
      ? [{ key: "admin" as ViewKey, label: navLabels.admin, icon: SlidersHorizontal, badge: pendingAdminCount }]
      : []),
  ];

  const depositAddr = data.receivingAddresses[depChain] || "";
  const referralLink = `${origin || "https://your-domain.com"}/register?ref=${data.referralCode}`;
  const projectionBase = data.activePrincipal > 0 ? data.activePrincipal : 1000;
  const chartData = Array.from({ length: 15 }, (_, d) => ({
    day: `D${d}`,
    projected: Number((projectionBase * (1 + data.dailyRate * d)).toFixed(2)),
  }));
  const filteredTx =
    txFilter === "ALL" ? data.transactions : data.transactions.filter((t) => t.type === txFilter);
  const initials = (data.user.fullName || data.user.email).slice(0, 2).toUpperCase();

  const renderSidebar = () => (
    <div className="flex flex-col h-full bg-[#05070A]">
      <div className="px-6 py-4 border-b border-[#1C2632] flex items-center justify-between">
        <button onClick={() => { setActiveView("overview"); setMobileNav(false); }} className="font-mono text-sm font-semibold tracking-tight text-slate-100">
          helion<span className="text-[#00E599]">.vault</span>
        </button>
        <button onClick={() => setMobileNav(false)} className="lg:hidden p-1 text-slate-400 hover:text-slate-100">
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.key;
          return (
            <button
              key={item.key}
              onClick={() => { setActiveView(item.key); setMobileNav(false); }}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                active ? "bg-[#101823] text-slate-50" : "text-slate-400 hover:text-slate-100 hover:bg-[#0D131C]"
              }`}
            >
              <span className="inline-flex items-center gap-3">
                <Icon className={`w-4 h-4 shrink-0 ${active ? "text-[#00E599]" : "text-slate-500"}`} />
                <span>{item.label}</span>
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="font-mono text-[11px] px-1.5 py-px rounded border border-amber-400/30 bg-amber-400/10 text-amber-300 tabular-nums">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#1C2632] space-y-3">
        <div className="flex items-center gap-3 px-2">
          <div className="h-8 w-8 rounded border border-[#1C2632] bg-[#0B0F15] flex items-center justify-center font-mono text-xs font-semibold text-[#00E599] shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-slate-100 truncate">{data.user.fullName || data.user.email.split("@")[0]}</div>
            <div className="font-mono text-[10px] text-slate-500 truncate">{data.user.email}</div>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md border border-[#1C2632] bg-[#0B0F15] hover:bg-[#101823] font-mono text-xs text-slate-300 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          {es ? "Cerrar sesión" : "Sign out"}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex text-slate-100">
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[#1C2632] sticky top-0 h-screen">
        {renderSidebar()}
      </aside>

      {mobileNav && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 border-r border-[#1C2632] h-full">{renderSidebar()}</div>
          <button className="flex-1 bg-black/70" onClick={() => setMobileNav(false)} aria-label="Close menu" />
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-14 border-b border-[#1C2632] bg-[#05070A]/90 backdrop-blur-md px-4 sm:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={() => setMobileNav(true)} className="lg:hidden p-1.5 rounded border border-[#1C2632] text-slate-300">
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="text-sm sm:text-base font-semibold text-slate-100 truncate">{navLabels[activeView]}</h1>
            <span className={`hidden sm:inline-flex font-mono text-[10px] px-2 py-0.5 rounded border ${statusTone(data.user.status)}`}>
              {data.user.status}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <LanguageSwitcher />
            <div className="hidden sm:block"><ThemeSwitcher compact /></div>
            <button
              onClick={() => loadState(true)}
              className="p-1.5 rounded border border-[#1C2632] bg-[#0B0F15] text-slate-400 hover:text-[#00E599]"
              title={es ? "Actualizar saldo" : "Refresh live balance"}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            </button>
            <button
              onClick={() => setActiveView("deposit")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-mono text-xs font-semibold bg-[#00E599] text-[#05070A] hover:bg-[#33ECB0] whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              {es ? "Depositar" : "Deposit"}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-[1200px] w-full mx-auto space-y-6">
          {/* OVERVIEW */}
          {activeView === "overview" && (
            <div className="space-y-6">
              <div className="relative rounded-lg border border-[#1C2632] bg-[#0B0F15] p-6 terminal-frame-glow">
                <span className="pointer-events-none absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-[#00E599]/80" />
                <span className="pointer-events-none absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-[#00E599]/80" />
                <span className="pointer-events-none absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-[#00E599]/80" />
                <span className="pointer-events-none absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-[#00E599]/80" />
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                  <div className="space-y-1.5">
                    <div className="font-mono text-[11px] text-slate-500">
                      &gt;_ {es ? "saldo_disponible.usdt (libro neon)" : "available_balance.usdt (neon ledger)"}
                    </div>
                    <div className="font-mono text-3xl sm:text-4xl font-semibold text-slate-50 tabular-nums phosphor-glow">
                      {formatCurrency(data.availableBalance)}
                    </div>
                    <p className="text-xs text-slate-400">
                      {data.availableBalance === 0 && data.activePrincipal === 0
                        ? es
                          ? "Tu cuenta inicia en $0.00. Fondea con USDT, banco o tarjeta para comenzar."
                          : "Your account starts at $0.00. Fund via USDT, bank transfer, or card to begin earning."
                        : es
                          ? `Objetivo ${(data.dailyRate * 100).toFixed(2)}% diario en posiciones activas.`
                          : `Earning target ${(data.dailyRate * 100).toFixed(2)}% daily across active vault positions.`}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => setActiveView("deposit")} className="inline-flex items-center gap-2 px-4 py-2 rounded font-mono text-xs font-semibold bg-[#00E599] text-[#05070A] hover:bg-[#33ECB0]">
                      <Wallet className="w-3.5 h-3.5" />
                      {es ? "Fondear Cuenta" : "Fund Account"}
                    </button>
                    <button onClick={handleClaim} disabled={busyKey === "claim" || data.activePrincipal <= 0} className="inline-flex items-center gap-2 px-4 py-2 rounded font-mono text-xs border border-[#243242] bg-[#05070A] text-slate-200 hover:border-[#00E599]/50 disabled:opacity-50">
                      {busyKey === "claim" ? (es ? "Reclamando..." : "Claiming...") : (es ? "Reclamar 24h" : "Claim 24h Rewards")}
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-[#1C2632] rounded-lg bg-[#0B0F15] divide-y sm:divide-y-0 sm:divide-x divide-[#1C2632]">
                {[
                  { label: es ? "saldo_disponible" : "available_balance", val: formatCurrency(data.availableBalance), accent: true },
                  { label: es ? "capital_en_boveda" : "active_principal", val: formatCurrency(data.activePrincipal) },
                  { label: es ? "recompensas" : "rewards_claimed", val: formatCurrency(data.totalRewardsClaimed) },
                  { label: es ? "comisiones_ref" : "referral_earned", val: formatCurrency(data.affiliateStats.totalEarned) },
                ].map((k) => (
                  <div key={k.label} className="p-5 space-y-1">
                    <div className="font-mono text-[11px] text-slate-500">{k.label}</div>
                    <div className={`font-mono text-xl font-semibold tabular-nums ${k.accent ? "text-[#00E599]" : "text-slate-100"}`}>{k.val}</div>
                  </div>
                ))}
              </div>

              <EverythingOverview
                es={es}
                nowMs={nowMs}
                userName={data.user.fullName || data.user.email.split("@")[0]}
                userEmail={data.user.email}
                referralCode={data.referralCode}
                availableBalance={data.availableBalance}
                activePrincipal={data.activePrincipal}
                waitingToClaim={data.waitingToClaim ?? 0}
                totalRewardsClaimed={data.totalRewardsClaimed}
                pendingDepositsTotal={data.pendingDepositsTotal}
                dailyRate={data.dailyRate}
                affiliateEarned={data.affiliateStats.totalEarned}
                readyToClaimCount={data.readyToClaimCount ?? 0}
                lockedCount={data.lockedCount ?? 0}
                unlockedCount={data.unlockedCount ?? 0}
                activePositionsCount={data.investments.filter((i) => i.status === "ACTIVE").length}
                earliestUnlockAt={data.earliestUnlockAt ?? null}
                twoFactorEnabled={data.twoFactorEnabled}
                backupCodesCount={data.backupCodesCount}
                whitelistedCount={data.whitelistedAddresses.length}
                checklist={data.checklist ?? { funded: false, claimed: false, twoFactor: false }}
                onNavigate={(v) => setActiveView(v as ViewKey)}
                onClaimNow={handleClaim}
              />

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <form onSubmit={submitInvest} className="lg:col-span-5 rounded-lg border border-[#1C2632] bg-[#0B0F15] p-6 space-y-4">
                  <div className="space-y-1">
                    <div className="font-mono text-[11px] text-[#00E599]">vault.allocate</div>
                    <h2 className="text-base font-semibold text-slate-100">{data.defaultPlan.name}</h2>
                    <p className="text-xs text-slate-400">
                      {es
                        ? `Bloqueo ${data.defaultPlan.lockDays} días · ${(data.dailyRate * 100).toFixed(2)}% diario · reclamo cada ${data.defaultPlan.claimIntervalHours}h.`
                        : `Lock funds for ${data.defaultPlan.lockDays} days to earn ${(data.dailyRate * 100).toFixed(2)}% daily with ${data.defaultPlan.claimIntervalHours}h claims.`}
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <label className="font-mono text-[11px] text-slate-400">{es ? "Monto (USDT)" : "Amount (USDT)"}</label>
                    <input type="number" min="10" step="0.01" required value={investAmt} onChange={(e) => setInvestAmt(e.target.value)} placeholder="100.00" className="w-full rounded border border-[#1C2632] bg-[#05070A] px-3.5 py-2.5 font-mono text-sm text-slate-100 focus:border-[#00E599] outline-none" />
                  </div>
                  <button type="submit" disabled={busyKey === "invest" || data.availableBalance < 10} className="w-full py-2.5 rounded font-mono text-xs font-semibold bg-[#00E599] text-[#05070A] hover:bg-[#33ECB0] disabled:opacity-50">
                    {busyKey === "invest" ? (es ? "Asignando..." : "Allocating...") : (es ? "Asignar a Bóveda" : "Allocate to Vault")}
                  </button>
                </form>

                <div className="lg:col-span-7 rounded-lg border border-[#1C2632] bg-[#0B0F15] p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base font-semibold text-slate-100">{es ? "Posiciones y Bloqueos" : "Positions & Lockups"}</h2>
                    <div className="flex items-center gap-1 font-mono text-[10px]">
                      {(["ALL", "CLAIMABLE", "LOCKED", "UNLOCKED"] as const).map((f) => (
                        <button key={f} type="button" onClick={() => setPosFilter(f)} className={`px-2 py-1 rounded border ${posFilter === f ? "border-[#00E599] bg-[#00E599]/15 text-[#00E599]" : "border-[#1C2632] text-slate-400 hover:text-slate-100"}`}>
                          {f}
                        </button>
                      ))}
                    </div>
                  </div>
                  {data.investments.length === 0 ? (
                    <div className="py-10 text-center font-mono text-xs text-slate-500 border border-dashed border-[#1C2632] rounded">
                      {es ? "Sin posiciones todavía. Fondea tu saldo y asigna para comenzar." : "No vault positions yet. Fund your balance and allocate to start."}
                    </div>
                  ) : (
                    <div className="divide-y divide-[#1C2632]">
                      {data.investments.filter((inv) => {
                        if (posFilter === "ALL") return true;
                        const unlocked = inv.isUnlocked ?? (inv.unlockAt && nowMs > 0 ? new Date(inv.unlockAt).getTime() <= nowMs : false);
                        if (posFilter === "CLAIMABLE") return inv.status === "ACTIVE" && Boolean(inv.claimReady);
                        if (posFilter === "LOCKED") return inv.status === "ACTIVE" && !unlocked;
                        return unlocked;
                      }).map((inv) => {
                        const remainingMs = inv.unlockAt && nowMs > 0 ? new Date(inv.unlockAt).getTime() - nowMs : 1;
                        const unlocked = inv.status === "ACTIVE" && nowMs > 0 && remainingMs <= 0;
                        return (
                          <div key={inv.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <div className="text-sm font-medium text-slate-100">{inv.planName}</div>
                              <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                                {formatCurrency(inv.principalAmount)} · {inv.status}
                                {inv.status === "ACTIVE" && nowMs > 0 && ` · unlock: ${formatCountdown(remainingMs)}`}
                              </div>
                            </div>
                            {inv.status === "ACTIVE" ? (
                              <button onClick={() => handleUnlock(inv.id)} disabled={!unlocked || busyKey === `unlock-${inv.id}`} className="px-3 py-1.5 rounded font-mono text-[11px] border border-[#243242] bg-[#05070A] text-slate-200 hover:border-[#00E599]/50 disabled:opacity-40">
                                {unlocked ? (es ? "Desbloquear" : "Unlock Principal") : (es ? "Bloqueado" : "Locked")}
                              </button>
                            ) : (
                              <span className={`font-mono text-[10px] px-2 py-0.5 rounded border ${statusTone(inv.status)}`}>{inv.status}</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <BotTerminal compact dailyRatePct={data.dailyRate * 100} lockDays={data.defaultPlan.lockDays} userDeposits={data.activePrincipal} />

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 rounded-lg border border-[#1C2632] bg-[#0B0F15] p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="font-mono text-[11px] text-[#00E599]">equity.curve</div>
                      <h2 className="text-base font-semibold text-slate-100">{es ? "Curva de Proyeccion" : "Equity Curve Projection"}</h2>
                    </div>
                    <div className="flex items-center gap-1 font-mono text-[11px]">
                      {([7, 30, 90] as const).map((r) => (
                        <button key={r} type="button" onClick={() => setEquityRange(r)} className={`px-2.5 py-1 rounded border ${equityRange === r ? "border-[#00E599] bg-[#00E599]/15 text-[#00E599]" : "border-[#1C2632] text-slate-400 hover:text-slate-100"}`}>
                          {r}D
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={Array.from({ length: equityRange + 1 }, (_, d) => ({ day: `D${d}`, value: Number(((data.activePrincipal + data.availableBalance) + data.activePrincipal * data.dailyRate * d).toFixed(2)) }))}>
                        <defs>
                          <linearGradient id="helionEqGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#00E599" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#00E599" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1C2632" />
                        <XAxis dataKey="day" stroke="#64748B" fontSize={11} tickLine={false} interval={Math.max(0, Math.floor(equityRange / 6) - 1)} />
                        <YAxis stroke="#64748B" fontSize={11} tickLine={false} tickFormatter={(v) => `$${v}`} width={64} />
                        <Tooltip contentStyle={{ background: "#05070A", border: "1px solid #1C2632", fontSize: 12, fontFamily: "monospace" }} formatter={(val) => [formatCurrency(Number(val ?? 0)), "Projected"]} />
                        <Area type="monotone" dataKey="value" stroke="#00E599" strokeWidth={2} fill="url(#helionEqGrad)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                  {data.activePrincipal === 0 && data.availableBalance === 0 && (
                    <p className="font-mono text-[11px] text-slate-500">{es ? "Linea plana en $0.00 hasta confirmar tu primer deposito." : "Flat at $0.00 until your first deposit is confirmed."}</p>
                  )}
                </div>

                <div className="lg:col-span-4 rounded-lg border border-[#1C2632] bg-[#0B0F15] p-6 space-y-4">
                  <div>
                    <div className="font-mono text-[11px] text-[#00E599]">capital.allocation</div>
                    <h2 className="text-base font-semibold text-slate-100">{es ? "Asignacion por Red" : "Capital by Rail"}</h2>
                  </div>
                  {(!data.capitalByRail || data.capitalByRail.length === 0) ? (
                    <div className="py-12 text-center font-mono text-xs text-slate-500 border border-dashed border-[#1C2632] rounded">
                      {es ? "Sin depositos confirmados ($0.00)." : "No confirmed deposits yet ($0.00)."}
                    </div>
                  ) : (
                    <div className="space-y-3 font-mono text-xs">
                      {data.capitalByRail.map((r) => (
                        <div key={r.rail} className="space-y-1">
                          <div className="flex justify-between tabular-nums">
                            <span className="text-slate-200">{r.rail}</span>
                            <span className="text-[#00E599]">{formatCurrency(r.amount)} ({r.pct}%)</span>
                          </div>
                          <div className="h-1.5 rounded bg-[#1C2632] overflow-hidden">
                            <div className="h-full bg-[#00E599]" style={{ width: `${Math.min(100, r.pct)}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-lg border border-[#1C2632] bg-[#0B0F15] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-slate-100">{es ? "Actividad Reciente" : "Recent Activity"}</h2>
                  <button type="button" onClick={() => setActiveView("transactions" as ViewKey)} className="font-mono text-[11px] text-[#00E599] hover:underline">
                    {es ? "Ver todo" : "View ledger"}
                  </button>
                </div>
                {data.transactions.length === 0 ? (
                  <p className="font-mono text-xs text-slate-500">{es ? "Sin movimientos aun." : "No ledger activity yet."}</p>
                ) : (
                  <div className="divide-y divide-[#1C2632] font-mono text-xs tabular-nums">
                    {data.transactions.slice(0, 6).map((t) => (
                      <div key={t.id} className="py-2.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-slate-200 truncate">{t.description || t.type}</div>
                          <div className="text-[11px] text-slate-500">{t.type} {t.reference ? `/ ${t.reference}` : ""}</div>
                        </div>
                        <span className={t.direction === "CREDIT" ? "text-[#00E599]" : "text-slate-300"}>
                          {t.direction === "CREDIT" ? "+" : "-"}{formatCurrency(t.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* DEPOSIT */}
          {activeView === "deposit" && (
            <div className="space-y-6">
              <div className="rounded-lg border border-[#1C2632] bg-[#0B0F15] p-6 space-y-6">
                <div className="flex flex-wrap gap-2 border-b border-[#1C2632] pb-4 font-mono">
                  {(
                    [
                      { id: "CRYPTO", label: es ? "USDT (6 Redes)" : "USDT (6 Chains)", icon: Wallet },
                      { id: "BANK_TRANSFER", label: es ? "Banco" : "Bank Transfer", icon: Landmark },
                      { id: "CARD", label: es ? "Tarjeta" : "Card Payment", icon: CreditCard },
                    ] as const
                  ).map((tab) => {
                    const Icon = tab.icon;
                    return (
                      <button key={tab.id} type="button" onClick={() => setDepTab(tab.id)} className={`inline-flex items-center gap-2 px-4 py-2 rounded text-xs font-medium transition-colors ${depTab === tab.id ? "bg-[#00E599] text-[#05070A]" : "bg-[#05070A] border border-[#1C2632] text-slate-300 hover:border-[#00E599]/40"}`}>
                        <Icon className="w-3.5 h-3.5" />
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <form onSubmit={submitDeposit} className="lg:col-span-6 space-y-4">
                    {depTab === "CRYPTO" && (
                      <div className="space-y-2">
                        <label className="font-mono text-[11px] text-slate-400">{es ? "Red USDT" : "Select USDT Network"}</label>
                        <div className="grid grid-cols-3 gap-2">
                          {CHAINS.map((c) => (
                            <button key={c} type="button" onClick={() => setDepChain(c)} className={`py-2 rounded font-mono text-xs border transition-colors ${depChain === c ? "border-[#00E599] bg-[#00E599]/10 text-[#00E599]" : "border-[#1C2632] bg-[#05070A] text-slate-400 hover:text-slate-100"}`}>{c}</button>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="space-y-1.5">
                      <label className="font-mono text-[11px] text-slate-400">{es ? "Monto (USD / USDT, mín $10)" : "Deposit Amount (USD / USDT, min $10)"}</label>
                      <input type="number" min="10" step="0.01" required value={depAmt} onChange={(e) => setDepAmt(e.target.value)} placeholder="250.00" className="w-full rounded border border-[#1C2632] bg-[#05070A] px-3.5 py-2.5 font-mono text-sm text-slate-100 focus:border-[#00E599] outline-none" />
                    </div>
                    {depTab === "CRYPTO" && (
                      <div className="space-y-1.5">
                        <label className="font-mono text-[11px] text-slate-400">{es ? "Hash de transacción (opcional)" : "Transaction Hash (optional)"}</label>
                        <input type="text" value={depHash} onChange={(e) => setDepHash(e.target.value)} placeholder="0x... or txid" className="w-full rounded border border-[#1C2632] bg-[#05070A] px-3.5 py-2.5 font-mono text-xs text-slate-100 focus:border-[#00E599] outline-none" />
                      </div>
                    )}
                    <button type="submit" disabled={busyKey === "deposit"} className="w-full py-2.5 rounded font-mono text-xs font-semibold bg-[#00E599] text-[#05070A] hover:bg-[#33ECB0] disabled:opacity-50">
                      {busyKey === "deposit" ? (es ? "Enviando..." : "Submitting...") : (es ? "Enviar Depósito" : "Submit Deposit Request")}
                    </button>
                  </form>

                  <div className="lg:col-span-6 rounded-lg border border-[#1C2632] bg-[#05070A] p-5 space-y-4">
                    {depTab === "CRYPTO" ? (
                      <>
                        <div className="font-mono text-xs text-[#00E599]">{railDisplayName(depChain)}</div>
                        <div className="flex flex-col sm:flex-row items-center gap-4">
                          <QrCode value={depositAddr} size={136} />
                          <div className="flex-1 min-w-0 space-y-2 w-full">
                            <div className="font-mono text-[10px] text-slate-500">{es ? "Dirección de depósito" : "Receiving wallet address"}</div>
                            <div className="break-all font-mono text-xs text-slate-200 bg-[#0B0F15] border border-[#1C2632] rounded p-2.5">{depositAddr}</div>
                            <button type="button" onClick={() => handleCopy(depositAddr, "dep", es ? "Dirección copiada." : "Deposit address copied.")} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-mono text-[11px] border border-[#1C2632] bg-[#0B0F15] text-slate-200 hover:border-[#00E599]/50">
                              {copiedKey === "dep" ? <Check className="w-3.5 h-3.5 text-[#00E599]" /> : <Copy className="w-3.5 h-3.5" />}
                              {copiedKey === "dep" ? (es ? "Copiado" : "Copied") : (es ? "Copiar dirección" : "Copy address")}
                            </button>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="space-y-2 text-xs text-slate-400">
                        <div className="font-mono text-[#00E599]">{railDisplayName(depTab)}</div>
                        <p>{es ? "Envía tu solicitud para generar un código de referencia único y acreditar tu saldo al confirmarse." : "Submit your request to generate a unique reference code and credit your balance upon confirmation."}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-[#1C2632] bg-[#0B0F15] p-6 space-y-4">
                <h2 className="text-sm font-semibold text-slate-100">{es ? "Historial de Depósitos" : "Deposit History"}</h2>
                {data.deposits.length === 0 ? (
                  <p className="font-mono text-xs text-slate-500">{es ? "Sin depósitos todavía." : "No deposits submitted yet."}</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left font-mono text-xs">
                      <thead className="text-slate-500 border-b border-[#1C2632]">
                        <tr><th className="py-2 pr-4">Date</th><th className="py-2 pr-4">Ref</th><th className="py-2 pr-4">Rail</th><th className="py-2 pr-4">Amount</th><th className="py-2">Status</th></tr>
                      </thead>
                      <tbody className="divide-y divide-[#1C2632]">
                        {data.deposits.map((d) => (
                          <tr key={d.id}>
                            <td className="py-2.5 pr-4 text-slate-400 whitespace-nowrap">{formatDateTime(d.createdAt)}</td>
                            <td className="py-2.5 pr-4 text-slate-200">{d.externalReference || "—"}</td>
                            <td className="py-2.5 pr-4 text-slate-300">{railDisplayName(d.network || d.paymentMethod)}</td>
                            <td className="py-2.5 pr-4 text-slate-100 tabular-nums">{formatCurrency(d.amount)}</td>
                            <td className="py-2.5"><span className={`px-2 py-0.5 rounded border text-[10px] ${statusTone(d.status)}`}>{d.status}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* WITHDRAW */}
          {activeView === "withdraw" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form onSubmit={submitWithdraw} className="lg:col-span-5 rounded-lg border border-[#1C2632] bg-[#0B0F15] p-6 space-y-4">
                <div className="space-y-1">
                  <div className="font-mono text-[11px] text-[#00E599]">withdraw.request</div>
                  <div className="font-mono text-xl font-semibold text-slate-100 tabular-nums">{formatCurrency(data.availableBalance)} {es ? "disponible" : "available"}</div>
                </div>
                <div className="space-y-1.5">
                  <label className="font-mono text-[11px] text-slate-400">{es ? "Método" : "Method"}</label>
                  <select value={wdrMethod} onChange={(e) => setWdrMethod(e.target.value as "CRYPTO" | "BANK_TRANSFER" | "CARD")} className="w-full rounded border border-[#1C2632] bg-[#05070A] px-3 py-2.5 font-mono text-xs text-slate-100">
                    <option value="CRYPTO">USDT Crypto</option>
                    <option value="BANK_TRANSFER">{es ? "Transferencia Bancaria" : "Bank Transfer"}</option>
                    <option value="CARD">{es ? "Tarjeta" : "Card Payout"}</option>
                  </select>
                </div>
                {wdrMethod === "CRYPTO" && (
                  <div className="space-y-1.5">
                    <label className="font-mono text-[11px] text-slate-400">{es ? "Red" : "Network"}</label>
                    <select value={wdrChain} onChange={(e) => setWdrChain(e.target.value as UsdtChain)} className="w-full rounded border border-[#1C2632] bg-[#05070A] px-3 py-2.5 font-mono text-xs text-slate-100">
                      {CHAINS.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                )}
                <div className="space-y-1.5">
                  <label className="font-mono text-[11px] text-slate-400">{es ? "Dirección / Cuenta destino" : "Destination Address / Account"}</label>
                  <input required value={wdrDest} onChange={(e) => setWdrDest(e.target.value)} placeholder="Wallet address or IBAN" className="w-full rounded border border-[#1C2632] bg-[#05070A] px-3.5 py-2.5 font-mono text-xs text-slate-100 focus:border-[#00E599] outline-none" />
                </div>
                <div className="space-y-1.5">
                  <label className="font-mono text-[11px] text-slate-400">{es ? "Monto (USDT)" : "Amount (USDT)"}</label>
                  <input type="number" min="10" step="0.01" required value={wdrAmt} onChange={(e) => setWdrAmt(e.target.value)} placeholder="100.00" className="w-full rounded border border-[#1C2632] bg-[#05070A] px-3.5 py-2.5 font-mono text-sm text-slate-100 focus:border-[#00E599] outline-none" />
                </div>
                {data.twoFactorEnabled && (
                  <div className="space-y-1.5">
                    <label className="font-mono text-[11px] text-[#00E599]">{es ? "Código 2FA (requerido)" : "2FA Authenticator Code (required)"}</label>
                    <input required value={wdrTotp} onChange={(e) => setWdrTotp(e.target.value)} placeholder="123456 or backup code" className="w-full rounded border border-[#00E599]/40 bg-[#05070A] px-3.5 py-2.5 font-mono text-sm text-slate-100 outline-none" />
                  </div>
                )}
                <button type="submit" disabled={busyKey === "withdraw" || data.availableBalance < 10} className="w-full py-2.5 rounded font-mono text-xs font-semibold bg-[#00E599] text-[#05070A] hover:bg-[#33ECB0] disabled:opacity-50">
                  {busyKey === "withdraw" ? (es ? "Enviando..." : "Submitting...") : (es ? "Solicitar Retiro" : "Request Withdrawal")}
                </button>
              </form>

              <div className="lg:col-span-7 rounded-lg border border-[#1C2632] bg-[#0B0F15] p-6 space-y-4">
                <h2 className="text-sm font-semibold text-slate-100">{es ? "Historial de Retiros" : "Withdrawal History"}</h2>
                {data.withdrawals.length === 0 ? (
                  <p className="font-mono text-xs text-slate-500">{es ? "Sin retiros todavía." : "No withdrawals requested yet."}</p>
                ) : (
                  <div className="divide-y divide-[#1C2632]">
                    {data.withdrawals.map((w) => (
                      <div key={w.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-mono text-sm text-slate-100 tabular-nums">{formatCurrency(w.amount)} · {w.network || w.paymentMethod}</div>
                          <div className="font-mono text-[11px] text-slate-500 truncate max-w-xs">{w.destination} · {formatDateTime(w.requestedAt)}</div>
                        </div>
                        <span className={`font-mono text-[10px] px-2 py-0.5 rounded border ${statusTone(w.status)}`}>{w.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TRANSACTIONS */}
          {activeView === "transactions" && (
            <div className="rounded-lg border border-[#1C2632] bg-[#0B0F15] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
                  {["ALL", "DEPOSIT", "INVESTMENT_FUNDING", "REWARD_CLAIM", "REALIZED_RETURN", "WITHDRAWAL", "REVERSAL"].map((t) => (
                    <button key={t} onClick={() => setTxFilter(t)} className={`px-2.5 py-1 rounded border ${txFilter === t ? "border-[#00E599] bg-[#00E599]/10 text-[#00E599]" : "border-[#1C2632] bg-[#05070A] text-slate-400"}`}>{t}</button>
                  ))}
                </div>
                <button onClick={exportCsv} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#1C2632] bg-[#05070A] font-mono text-xs text-slate-200 hover:border-[#00E599]/50">
                  <Download className="w-3.5 h-3.5" />
                  CSV
                </button>
              </div>
              {filteredTx.length === 0 ? (
                <p className="font-mono text-xs text-slate-500 py-8 text-center">{es ? "Sin transacciones aún." : "No ledger transactions yet."}</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left font-mono text-xs">
                    <thead className="text-slate-500 border-b border-[#1C2632]">
                      <tr><th className="py-2 pr-4">Date</th><th className="py-2 pr-4">Type</th><th className="py-2 pr-4">Description</th><th className="py-2 pr-4">Ref</th><th className="py-2 text-right">Amount</th></tr>
                    </thead>
                    <tbody className="divide-y divide-[#1C2632]">
                      {filteredTx.map((t) => (
                        <tr key={t.id}>
                          <td className="py-2.5 pr-4 text-slate-400 whitespace-nowrap">{formatDateTime(t.createdAt)}</td>
                          <td className="py-2.5 pr-4 text-slate-200">{t.type}</td>
                          <td className="py-2.5 pr-4 text-slate-400">{t.description || "—"}</td>
                          <td className="py-2.5 pr-4 text-slate-500">{t.reference || "—"}</td>
                          <td className={`py-2.5 text-right tabular-nums ${t.direction === "CREDIT" ? "text-[#00E599]" : "text-rose-400"}`}>{t.direction === "CREDIT" ? "+" : "-"}{formatCurrency(t.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ANALYTICS */}
          {activeView === "analytics" && (
            <div className="rounded-lg border border-[#1C2632] bg-[#0B0F15] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-slate-100">{es ? "Proyección a 14 días" : "14-Day Yield Projection"}</h2>
                  <p className="text-xs text-slate-400">
                    {data.activePrincipal > 0
                      ? `${es ? "Basado en tu capital activo" : "Based on your active principal"} ${formatCurrency(data.activePrincipal)}`
                      : es ? "Vista previa sobre $1,000.00" : "Preview projection on $1,000.00"}
                  </p>
                </div>
                <span className="font-mono text-xs text-[#00E599] tabular-nums">14d est: {formatCurrency(chartData[chartData.length - 1].projected)}</span>
              </div>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid stroke="#1C2632" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="day" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} tickFormatter={(v) => `$${v}`} />
                    <Tooltip contentStyle={{ background: "#05070A", border: "1px solid #1C2632", fontSize: 12 }} />
                    <Area type="monotone" dataKey="projected" stroke="var(--hv-accent)" fill="var(--hv-accent-soft)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* AFFILIATES & REFERRALS */}
          {activeView === "affiliates" && (
            <div className="space-y-6">
              <div className="rounded-lg border border-[#1C2632] bg-[#0B0F15] p-6 space-y-4">
                <div className="space-y-1">
                  <div className="font-mono text-[11px] text-[#00E599]">affiliate.referral_link</div>
                  <h2 className="text-base font-semibold text-slate-100">{es ? "Invita y gana en 3 niveles" : "Invite & Earn Across 3 Tiers"}</h2>
                  <p className="text-xs text-slate-400">
                    {es
                      ? "Las comisiones se acreditan automáticamente en tu saldo real cuando tus referidos confirman depósitos o reclaman ganancias."
                      : "Commissions credit straight to your real Neon balance whenever referrals confirm deposits or claim rewards."}
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input readOnly value={referralLink} className="flex-1 rounded border border-[#1C2632] bg-[#05070A] px-3.5 py-2.5 font-mono text-xs text-[#00E599]" />
                  <button
                    onClick={() => handleCopy(referralLink, "ref", es ? "Enlace de referido copiado." : "Referral link copied.")}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-[#00E599] text-[#05070A] font-mono text-xs font-semibold hover:bg-[#33ECB0] whitespace-nowrap"
                  >
                    {copiedKey === "ref" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedKey === "ref" ? (es ? "Copiado" : "Copied") : (es ? "Copiar enlace" : "Copy Link")}
                  </button>
                </div>
                <div className="font-mono text-[11px] text-slate-500">
                  {es ? "Tu código:" : "Your code:"} <span className="text-slate-100 font-semibold">{data.referralCode}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-[#1C2632] rounded-lg bg-[#0B0F15] divide-y sm:divide-y-0 sm:divide-x divide-[#1C2632]">
                {[
                  { label: es ? "comisiones_totales" : "total_earned", val: formatCurrency(data.affiliateStats.totalEarned), accent: true },
                  { label: "tier_1 (5% dep · 8% yld)", val: `${data.affiliateStats.tier1Count} users` },
                  { label: "tier_2 (2% dep · 4% yld)", val: `${data.affiliateStats.tier2Count} users` },
                  { label: "tier_3 (1% dep · 2% yld)", val: `${data.affiliateStats.tier3Count} users` },
                ].map((k) => (
                  <div key={k.label} className="p-5 space-y-1">
                    <div className="font-mono text-[11px] text-slate-500">{k.label}</div>
                    <div className={`font-mono text-xl font-semibold tabular-nums ${k.accent ? "text-[#00E599]" : "text-slate-100"}`}>{k.val}</div>
                  </div>
                ))}
              </div>

              <EverythingOverview
                es={es}
                nowMs={nowMs}
                userName={data.user.fullName || data.user.email.split("@")[0]}
                userEmail={data.user.email}
                referralCode={data.referralCode}
                availableBalance={data.availableBalance}
                activePrincipal={data.activePrincipal}
                waitingToClaim={data.waitingToClaim ?? 0}
                totalRewardsClaimed={data.totalRewardsClaimed}
                pendingDepositsTotal={data.pendingDepositsTotal}
                dailyRate={data.dailyRate}
                affiliateEarned={data.affiliateStats.totalEarned}
                readyToClaimCount={data.readyToClaimCount ?? 0}
                lockedCount={data.lockedCount ?? 0}
                unlockedCount={data.unlockedCount ?? 0}
                activePositionsCount={data.investments.filter((i) => i.status === "ACTIVE").length}
                earliestUnlockAt={data.earliestUnlockAt ?? null}
                twoFactorEnabled={data.twoFactorEnabled}
                backupCodesCount={data.backupCodesCount}
                whitelistedCount={data.whitelistedAddresses.length}
                checklist={data.checklist ?? { funded: false, claimed: false, twoFactor: false }}
                onNavigate={(v) => setActiveView(v as ViewKey)}
                onClaimNow={handleClaim}
              />

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-6 rounded-lg border border-[#1C2632] bg-[#0B0F15] p-6 space-y-4">
                  <h3 className="text-sm font-semibold text-slate-100">{es ? "Tu Red" : "Downline Network"} ({data.affiliates.length})</h3>
                  {data.affiliates.length === 0 ? (
                    <p className="font-mono text-xs text-slate-500">{es ? "Aún no tienes referidos." : "No referred users yet."}</p>
                  ) : (
                    <div className="divide-y divide-[#1C2632]">
                      {data.affiliates.map((m) => (
                        <div key={m.id} className="py-3 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-slate-100">{m.name} <span className="font-mono text-[10px] text-[#00E599]">T{m.tier}</span></div>
                            <div className="font-mono text-[10px] text-slate-500 truncate">{m.email}</div>
                          </div>
                          <div className="text-right font-mono text-[11px] tabular-nums">
                            <div className="text-slate-200">{formatCurrency(m.activePrincipal)}</div>
                            <div className="text-[#00E599]">+{formatCurrency(m.commissionGenerated)}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="lg:col-span-6 rounded-lg border border-[#1C2632] bg-[#0B0F15] p-6 space-y-4">
                  <h3 className="text-sm font-semibold text-slate-100">{es ? "Historial de Comisiones" : "Commission History"}</h3>
                  {data.commissions.length === 0 ? (
                    <p className="font-mono text-xs text-slate-500">{es ? "Sin comisiones aún." : "No commissions earned yet."}</p>
                  ) : (
                    <div className="divide-y divide-[#1C2632]">
                      {data.commissions.map((c) => (
                        <div key={c.id} className="py-3 flex items-center justify-between gap-3 font-mono text-xs">
                          <div className="min-w-0">
                            <div className="text-slate-200">Tier {c.tier} · {c.sourceType} ({(c.rate * 100).toFixed(0)}%)</div>
                            <div className="text-[10px] text-slate-500 truncate">{c.sourceName} · {c.reference}</div>
                          </div>
                          <div className="text-[#00E599] tabular-nums">+{formatCurrency(c.commissionAmount)}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* SECURITY & REAL 2FA */}
          {activeView === "security" && (
            <div className="space-y-6">
              <div className="rounded-lg border border-[#1C2632] bg-[#0B0F15] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-mono text-[11px] text-[#00E599]">security.totp_2fa</div>
                    <h2 className="text-base font-semibold text-slate-100">
                      {es ? "Autenticación de Dos Factores (TOTP)" : "Two-Factor Authentication (TOTP)"}
                    </h2>
                    <p className="text-xs text-slate-400">
                      {es
                        ? "Compatible con Google Authenticator y Authy. Se requiere en cada retiro cuando está activa."
                        : "Works with Google Authenticator and Authy. Required for withdrawals when enabled."}
                    </p>
                  </div>
                  <span className={`font-mono text-[11px] px-2.5 py-1 rounded border ${data.twoFactorEnabled ? statusTone("ACTIVE") : statusTone("PENDING")}`}>
                    {data.twoFactorEnabled ? (es ? "ACTIVO" : "ENABLED") : (es ? "INACTIVO" : "DISABLED")}
                  </span>
                </div>

                {!data.twoFactorEnabled && !setup2FA && (
                  <button onClick={start2FASetup} disabled={busyKey === "2fa-setup"} className="px-4 py-2 rounded bg-[#00E599] text-[#05070A] font-mono text-xs font-semibold hover:bg-[#33ECB0]">
                    {busyKey === "2fa-setup" ? "Generating..." : (es ? "Configurar 2FA" : "Enable TOTP 2FA")}
                  </button>
                )}

                {setup2FA && (
                  <form onSubmit={enable2FA} className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center pt-2 border-t border-[#1C2632]">
                    <div className="md:col-span-4 flex justify-center">
                      <QrCode value={setup2FA.otpauthUri} size={156} label="2FA Authenticator QR" />
                    </div>
                    <div className="md:col-span-8 space-y-3">
                      <div className="font-mono text-[11px] text-slate-400">
                        {es ? "Escanea el QR o ingresa la clave manual:" : "Scan the QR or enter this manual secret:"}
                      </div>
                      <div className="font-mono text-xs text-[#00E599] break-all bg-[#05070A] border border-[#1C2632] rounded p-2.5">
                        {setup2FA.secret}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <input required maxLength={6} value={totpInput} onChange={(e) => setTotpInput(e.target.value)} placeholder="6-digit code" className="w-40 rounded border border-[#1C2632] bg-[#05070A] px-3 py-2 font-mono text-sm text-slate-100 outline-none focus:border-[#00E599]" />
                        <button type="submit" disabled={busyKey === "2fa-enable"} className="px-4 py-2 rounded bg-[#00E599] text-[#05070A] font-mono text-xs font-semibold">
                          {es ? "Verificar y Activar" : "Verify & Enable"}
                        </button>
                        <button type="button" onClick={() => setSetup2FA(null)} className="px-3 py-2 rounded border border-[#1C2632] font-mono text-xs text-slate-400">
                          {es ? "Cancelar" : "Cancel"}
                        </button>
                      </div>
                    </div>
                  </form>
                )}

                {newBackupCodes && (
                  <div className="rounded border border-amber-400/30 bg-amber-400/10 p-4 space-y-2">
                    <div className="font-mono text-xs font-semibold text-amber-300">
                      {es ? "Guarda estos códigos de respaldo fuera de línea (solo se muestran una vez):" : "Save these backup codes offline (shown once):"}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs text-slate-100">
                      {newBackupCodes.map((c) => (
                        <div key={c} className="bg-[#05070A] border border-[#1C2632] rounded px-2 py-1 text-center">{c}</div>
                      ))}
                    </div>
                  </div>
                )}

                {data.twoFactorEnabled && (
                  <form onSubmit={disable2FA} className="flex flex-wrap gap-2 pt-2 border-t border-[#1C2632]">
                    <input required value={disableCode} onChange={(e) => setDisableCode(e.target.value)} placeholder={es ? "Código 2FA o respaldo" : "TOTP or backup code"} className="w-56 rounded border border-[#1C2632] bg-[#05070A] px-3 py-2 font-mono text-xs text-slate-100" />
                    <button type="submit" disabled={busyKey === "2fa-disable"} className="px-4 py-2 rounded border border-rose-500/40 text-rose-400 font-mono text-xs hover:bg-rose-500/10">
                      {es ? "Desactivar 2FA" : "Disable 2FA"}
                    </button>
                    <span className="self-center font-mono text-[11px] text-slate-500">
                      {data.backupCodesCount} {es ? "códigos de respaldo activos" : "backup codes stored"}
                    </span>
                  </form>
                )}
              </div>

              {/* Whitelist */}
              <div className="rounded-lg border border-[#1C2632] bg-[#0B0F15] p-6 space-y-4">
                <h2 className="text-base font-semibold text-slate-100">{es ? "Direcciones de Retiro en Lista Blanca" : "Whitelisted Withdrawal Addresses"}</h2>
                <form onSubmit={addWhitelist} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input required value={wlLabel} onChange={(e) => setWlLabel(e.target.value)} placeholder={es ? "Etiqueta (ej. Binance)" : "Label (e.g. Binance)"} className="sm:col-span-3 rounded border border-[#1C2632] bg-[#05070A] px-3 py-2 font-mono text-xs text-slate-100" />
                  <select value={wlNet} onChange={(e) => setWlNet(e.target.value as UsdtChain)} className="sm:col-span-2 rounded border border-[#1C2632] bg-[#05070A] px-3 py-2 font-mono text-xs text-slate-100">
                    {CHAINS.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <input required value={wlAddr} onChange={(e) => setWlAddr(e.target.value)} placeholder="Wallet address" className="sm:col-span-5 rounded border border-[#1C2632] bg-[#05070A] px-3 py-2 font-mono text-xs text-slate-100" />
                  <button type="submit" disabled={busyKey === "wl-add"} className="sm:col-span-2 rounded bg-[#00E599] text-[#05070A] font-mono text-xs font-semibold py-2">
                    {es ? "Guardar" : "Save"}
                  </button>
                </form>
                {data.whitelistedAddresses.length === 0 ? (
                  <p className="font-mono text-xs text-slate-500">{es ? "Sin direcciones guardadas." : "No whitelisted addresses yet."}</p>
                ) : (
                  <div className="divide-y divide-[#1C2632]">
                    {data.whitelistedAddresses.map((a) => (
                      <div key={a.id} className="py-2.5 flex items-center justify-between gap-3 font-mono text-xs">
                        <div className="min-w-0">
                          <span className="text-slate-100">{a.label}</span> <span className="text-[#00E599]">({a.network})</span>
                          <div className="text-[11px] text-slate-500 truncate">{a.address}</div>
                        </div>
                        <button onClick={() => removeWhitelist(a.id)} className="p-1.5 text-slate-500 hover:text-rose-400" aria-label="Remove address">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Audit Log */}
              <div className="rounded-lg border border-[#1C2632] bg-[#0B0F15] p-6 space-y-4">
                <h2 className="text-base font-semibold text-slate-100">{es ? "Registro de Auditoría" : "Security Audit Log"}</h2>
                {data.auditLogs.length === 0 ? (
                  <p className="font-mono text-xs text-slate-500">{es ? "Sin eventos registrados aún." : "No audit events yet."}</p>
                ) : (
                  <div className="divide-y divide-[#1C2632] max-h-72 overflow-y-auto">
                    {data.auditLogs.map((l) => (
                      <div key={l.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                        <div className="min-w-0">
                          <span className="text-[#00E599] uppercase text-[10px] mr-2">[{l.category}]</span>
                          <span className="text-slate-200">{l.detail}</span>
                        </div>
                        <span className="text-[10px] text-slate-500 whitespace-nowrap">{formatDateTime(l.createdAt)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ADMIN CONSOLE */}
          {activeView === "admin" && isAdmin && data.adminData && (
            <div className="space-y-6">
              {data.adminData.summary && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 border border-[#1C2632] rounded-lg bg-[#0B0F15] divide-y sm:divide-y-0 sm:divide-x divide-[#1C2632]">
                  {[
                    ["Total Users", String(data.adminData.summary.totalUsers), `${data.adminData.summary.activeUsers} active`],
                    ["Confirmed Deposits", formatCurrency(data.adminData.summary.totalConfirmedDepositsUsd), "All-time credited"],
                    ["Active Principal", formatCurrency(data.adminData.summary.totalActivePrincipalUsd), "Locked in vaults"],
                    ["Pending Deposits", String(data.adminData.summary.pendingDepositsCount), formatCurrency(data.adminData.summary.pendingDepositsUsd)],
                    ["Pending Withdrawals", String(data.adminData.summary.pendingWithdrawalsCount), formatCurrency(data.adminData.summary.pendingWithdrawalsUsd)],
                  ].map(([lbl, val, sub]) => (
                    <div key={lbl} className="p-4 space-y-1">
                      <div className="font-mono text-[11px] text-slate-500">{lbl}</div>
                      <div className="font-mono text-xl font-semibold text-[#00E599] tabular-nums">{val}</div>
                      <div className="font-mono text-[11px] text-slate-400">{sub}</div>
                    </div>
                  ))}
                </div>
              )}

              <div className="rounded-lg border border-[#1C2632] bg-[#0B0F15] p-6 space-y-4">
                <h2 className="text-base font-semibold text-slate-100">Pending Deposits ({data.adminData.pendingDeposits.length})</h2>
                {data.adminData.pendingDeposits.length === 0 ? (
                  <p className="font-mono text-xs text-slate-500">All deposits processed.</p>
                ) : (
                  <div className="divide-y divide-[#1C2632]">
                    {data.adminData.pendingDeposits.map((d) => (
                      <div key={d.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-100">{d.userName} · <span className="font-mono text-[#00E599]">{formatCurrency(d.amount)}</span></div>
                          <div className="font-mono text-[11px] text-slate-500">{d.userEmail} · {d.network || d.paymentMethod} · Ref {d.externalReference}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button onClick={() => adminDepositDecision(d.id, "CONFIRMED")} disabled={busyKey === `adep-${d.id}`} className="px-3 py-1.5 rounded font-mono text-[11px] font-semibold bg-[#00E599] text-[#05070A] hover:bg-[#33ECB0]">Confirm &amp; Credit</button>
                          <button onClick={() => adminDepositDecision(d.id, "REJECTED")} disabled={busyKey === `adep-${d.id}`} className="px-3 py-1.5 rounded font-mono text-[11px] border border-rose-500/40 text-rose-400 hover:bg-rose-500/10">Reject</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-[#1C2632] bg-[#0B0F15] p-6 space-y-4">
                <h2 className="text-base font-semibold text-slate-100">Pending Withdrawals ({data.adminData.pendingWithdrawals.length})</h2>
                {data.adminData.pendingWithdrawals.length === 0 ? (
                  <p className="font-mono text-xs text-slate-500">No pending withdrawals.</p>
                ) : (
                  <div className="divide-y divide-[#1C2632]">
                    {data.adminData.pendingWithdrawals.map((w) => (
                      <div key={w.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-100">{w.userName} · <span className="font-mono text-amber-300">{formatCurrency(w.amount)}</span></div>
                          <div className="font-mono text-[11px] text-slate-500 truncate max-w-md">{w.userEmail} · {w.network || w.paymentMethod} → {w.destination}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button onClick={() => adminWithdrawalDecision(w.id, "PAID")} disabled={busyKey === `awdr-${w.id}`} className="px-3 py-1.5 rounded font-mono text-[11px] font-semibold bg-[#00E599] text-[#05070A]">Mark Paid</button>
                          <button onClick={() => adminWithdrawalDecision(w.id, "REJECTED")} disabled={busyKey === `awdr-${w.id}`} className="px-3 py-1.5 rounded font-mono text-[11px] border border-rose-500/40 text-rose-400">Reject &amp; Refund</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-[#1C2632] bg-[#0B0F15] p-6 space-y-4">
                <h2 className="text-base font-semibold text-slate-100">Registered Users ({data.adminData.users.length})</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left font-mono text-xs">
                    <thead className="text-slate-500 border-b border-[#1C2632]">
                      <tr><th className="py-2 pr-4">User</th><th className="py-2 pr-4">Code</th><th className="py-2 pr-4">Role</th><th className="py-2 pr-4">Status</th><th className="py-2 pr-4">Deposits</th><th className="py-2 pr-4">Vault</th><th className="py-2">Action</th></tr>
                    </thead>
                    <tbody className="divide-y divide-[#1C2632]">
                      {data.adminData.users.map((u) => (
                        <tr key={u.id}>
                          <td className="py-2.5 pr-4"><div className="text-slate-100">{u.fullName}</div><div className="text-slate-500 text-[10px]">{u.email}</div></td>
                          <td className="py-2.5 pr-4 text-[#00E599] text-[10px]">{u.referralCode || "—"}</td>
                          <td className="py-2.5 pr-4 text-slate-300">{u.role}</td>
                          <td className="py-2.5 pr-4"><span className={`px-2 py-0.5 rounded border text-[10px] ${statusTone(u.status)}`}>{u.status}</span></td>
                          <td className="py-2.5 pr-4 tabular-nums text-slate-200">{formatCurrency(u.confirmedDeposits)}</td>
                          <td className="py-2.5 pr-4 tabular-nums text-[#00E599]">{formatCurrency(u.activePrincipal)}</td>
                          <td className="py-2.5">
                            {u.id !== data.user.id && (
                              <button onClick={() => adminSetUserStatus(u.id, u.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE")} disabled={busyKey === `ausr-${u.id}`} className="px-2.5 py-1 rounded border border-[#1C2632] bg-[#05070A] text-[10px] text-slate-300 hover:border-[#00E599]/50">
                                {u.status === "ACTIVE" ? "Suspend" : "Activate"}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {toast && (
        <div className={`fixed bottom-5 right-5 z-50 max-w-sm rounded-md border px-4 py-3 font-mono text-xs shadow-xl ${toast.kind === "ok" ? "border-[#00E599]/40 bg-[#0B0F15] text-[#00E599]" : "border-rose-500/40 bg-[#0B0F15] text-rose-300"}`}>
          {toast.msg}
        </div>
      )}
    </div>
  );
}