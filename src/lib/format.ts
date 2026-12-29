export function formatCurrency(amount: number, decimals = 2): string {
  if (!Number.isFinite(amount)) return "$0.00";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
}

export function formatCompactCurrency(amount: number): string {
  if (!Number.isFinite(amount)) return "$0";
  if (Math.abs(amount) >= 1_000_000) return `$${(amount / 1_000_000).toFixed(2)}M`;
  if (Math.abs(amount) >= 1_000) return `$${(amount / 1_000).toFixed(1)}K`;
  return formatCurrency(amount, 0);
}

export function formatDateTime(input: string | number): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(input));
}

export function formatCountdown(remainingMs: number): string {
  if (remainingMs <= 0) return "Ready";
  const totalSeconds = Math.floor(remainingMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (days > 0) {
    return `${days}d ${String(hours).padStart(2, "0")}h ${String(minutes).padStart(2, "0")}m`;
  }
  return `${String(hours).padStart(2, "0")}h ${String(minutes).padStart(2, "0")}m ${String(seconds).padStart(2, "0")}s`;
}

export function railDisplayName(rail: string | null): string {
  switch (rail) {
    case "TRC20": return "USDT · Tron (TRC20)";
    case "ERC20": return "USDT · Ethereum (ERC20)";
    case "BEP20": return "USDT · BNB Chain (BEP20)";
    case "ARB": return "USDT · Arbitrum One";
    case "POLYGON": return "USDT · Polygon PoS";
    case "SOL": return "USDT · Solana SPL";
    case "BANK_TRANSFER": return "Bank Transfer (Wire / SEPA)";
    case "CARD": return "Card Payment (Visa / MC)";
    default: return rail || "USDT";
  }
}