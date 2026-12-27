import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Activity,
  ArrowDownToLine,
  ArrowUpFromLine,
  ArrowUpRight,
  Bot,
  ChartNoAxesCombined,
  CircleDollarSign,
  Clock3,
  Layers3,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Wallet,
  Zap,
} from "lucide-react";
import { getCurrentUser } from "../../src/lib/auth";
import { prisma } from "../../src/lib/prisma";
import "./dashboard.css";

const money = (value: number, currency = "USD") =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(value);

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) redirect("/login");

  const [entries, activeInvestments, depositCount, withdrawalCount] =
    await Promise.all([
      prisma.ledgerEntry.findMany({
        where: { transaction: { userId: user.id } },
        select: {
          assetCode: true,
          direction: true,
          amount: true,
          createdAt: true,
          transaction: {
            select: {
              type: true,
              description: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 1000,
      }),
      prisma.investment.count({
        where: { userId: user.id, status: "ACTIVE" },
      }),
      prisma.deposit.count({ where: { userId: user.id } }),
      prisma.withdrawal.count({ where: { userId: user.id } }),
    ]);

  const balances = new Map<string, number>();

  for (const entry of entries) {
    const amount = Number(entry.amount);
    const current = balances.get(entry.assetCode) ?? 0;

    balances.set(
      entry.assetCode,
      current + (entry.direction === "CREDIT" ? amount : -amount)
    );
  }

  const totalUsd = balances.get("USD") ?? 0;
  const assetBalances = Array.from(balances.entries())
    .filter(([, amount]) => Math.abs(amount) > 0.00000001)
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));

  const recentEntries = entries.slice(0, 6);

  return (
    <main className="investor-shell">
      <aside className="investor-sidebar">
        <Link href="/" className="investor-brand">
          <span className="investor-brand-icon"><Layers3 size={22} /></span>
          <span>HELION<span>VAULT</span></span>
        </Link>

        <div className="sidebar-label">WORKSPACE</div>
        <nav className="investor-nav">
          <Link href="/dashboard" className="active">
            <LayoutDashboard size={18} /> Overview
          </Link>
          <Link href="/terminal">
            <Activity size={18} /> Helion AI Terminal
          </Link>
          <Link href="/plans">
            <Layers3 size={18} /> Investment Vaults
          </Link>
        </nav>

        <div className="sidebar-label">ACCOUNT</div>
        <nav className="investor-nav">
          <Link href="/dashboard">
            <Wallet size={18} /> Portfolio
          </Link>
          <Link href="/dashboard">
            <ArrowDownToLine size={18} /> Deposits
          </Link>
          <Link href="/dashboard">
            <ArrowUpFromLine size={18} /> Withdrawals
          </Link>
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-security">
            <ShieldCheck size={18} />
            <div>
              <strong>Account security</strong>
              <span>Protected investor access</span>
            </div>
          </div>
          <form action="/api/auth/logout" method="post">
            <button className="sidebar-logout" type="submit">
              <LogOut size={17} /> Sign out
            </button>
          </form>
        </div>
      </aside>

      <section className="investor-main">
        <header className="investor-topbar">
          <div>
            <span className="topbar-overline">INVESTOR WORKSPACE</span>
            <h1>Portfolio overview</h1>
          </div>
          <div className="topbar-user">
            <div className="user-avatar">
              {(user.fullName || user.email).slice(0, 1).toUpperCase()}
            </div>
            <div>
              <strong>{user.fullName || "Investor"}</strong>
              <span>{user.email}</span>
            </div>
          </div>
        </header>

        <div className="investor-content">
          <section className="welcome-row">
            <div>
              <p className="welcome-kicker">YOUR CAPITAL. YOUR STRATEGY.</p>
              <h2>Welcome back, {user.fullName?.split(" ")[0] || "Investor"}.</h2>
              <p>Your investment activity and portfolio, in one place.</p>
            </div>
            <span className={`account-status ${user.status.toLowerCase()}`}>
              <span /> {user.status}
            </span>
          </section>

          <section className="portfolio-hero">
            <div className="portfolio-hero-copy">
              <span className="metric-label">LEDGER USD BALANCE</span>
              <h2>{money(totalUsd)}</h2>
              <p>Available USD recorded in your account ledger</p>
            </div>
            <div className="portfolio-hero-icon">
              <CircleDollarSign size={38} />
            </div>
            <div className="portfolio-hero-footer">
              <span><ShieldCheck size={15} /> Account-linked balance</span>
              <span>Helion Vault Portfolio</span>
            </div>
          </section>

          <section className="investor-stats">
            <article className="investor-stat">
              <div className="stat-icon green"><ChartNoAxesCombined size={19} /></div>
              <span>Active investments</span>
              <strong>{activeInvestments}</strong>
              <small>Currently active positions</small>
            </article>
            <article className="investor-stat">
              <div className="stat-icon blue"><ArrowDownToLine size={19} /></div>
              <span>Deposit requests</span>
              <strong>{depositCount}</strong>
              <small>Recorded deposit activity</small>
            </article>
            <article className="investor-stat">
              <div className="stat-icon violet"><ArrowUpFromLine size={19} /></div>
              <span>Withdrawal requests</span>
              <strong>{withdrawalCount}</strong>
              <small>Recorded withdrawal activity</small>
            </article>
            <article className="investor-stat">
              <div className="stat-icon gold"><Wallet size={19} /></div>
              <span>Tracked assets</span>
              <strong>{assetBalances.length}</strong>
              <small>Assets with ledger balances</small>
            </article>
          </section>

          <section className="ai-feature">
            <div className="ai-feature-top">
              <div className="ai-icon"><Bot size={25} /></div>
              <span className="ai-live-label"><span /> HELION INTELLIGENCE</span>
            </div>
            <div className="ai-feature-body">
              <div>
                <p className="ai-kicker">QUANTITATIVE TRADING SYSTEM</p>
                <h2>Meet Helion AI.</h2>
                <p>
                  Live market intelligence, multi-strategy analysis,
                  signal scoring and risk-aware trading workflows.
                </p>
                <Link href="/terminal" className="ai-launch">
                  Open AI Trading Terminal <ArrowUpRight size={17} />
                </Link>
              </div>
              <div className="ai-feature-graphic">
                <div className="ai-orbit orbit-a" />
                <div className="ai-orbit orbit-b" />
                <div className="ai-core"><Zap size={36} /></div>
              </div>
            </div>
            <div className="ai-strategy-row">
              <span><Activity size={15} /> Momentum Intelligence</span>
              <span><ChartNoAxesCombined size={15} /> Mean Reversion</span>
              <span><Zap size={15} /> Volatility Intelligence</span>
            </div>
          </section>

          <div className="dashboard-lower-grid">
            <section className="dashboard-panel">
              <div className="panel-heading">
                <div>
                  <span className="panel-overline">ACCOUNT ACTIVITY</span>
                  <h3>Recent ledger entries</h3>
                </div>
                <Clock3 size={19} />
              </div>

              {recentEntries.length === 0 ? (
                <div className="empty-state">
                  <Wallet size={25} />
                  <strong>No ledger activity yet</strong>
                  <span>Your confirmed account transactions will appear here.</span>
                </div>
              ) : (
                <div className="activity-list">
                  {recentEntries.map((entry, index) => (
                    <div className="activity-item" key={`${entry.createdAt.toISOString()}-${index}`}>
                      <div className={`activity-symbol ${entry.direction.toLowerCase()}`}>
                        {entry.direction === "CREDIT"
                          ? <ArrowDownToLine size={17} />
                          : <ArrowUpFromLine size={17} />}
                      </div>
                      <div className="activity-description">
                        <strong>{entry.transaction.description || entry.transaction.type.replaceAll("_", " ")}</strong>
                        <span>{entry.assetCode} · {entry.createdAt.toLocaleDateString("en-US")}</span>
                      </div>
                      <strong className={entry.direction === "CREDIT" ? "credit-value" : "debit-value"}>
                        {entry.direction === "CREDIT" ? "+" : "−"}
                        {Number(entry.amount).toLocaleString("en-US", { maximumFractionDigits: 8 })}
                        {" "}{entry.assetCode}
                      </strong>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="dashboard-panel">
              <div className="panel-heading">
                <div>
                  <span className="panel-overline">ASSET BREAKDOWN</span>
                  <h3>Portfolio assets</h3>
                </div>
                <Wallet size={19} />
              </div>

              {assetBalances.length === 0 ? (
                <div className="empty-state">
                  <CircleDollarSign size={25} />
                  <strong>Your portfolio is ready</strong>
                  <span>Asset balances will appear after ledger transactions are recorded.</span>
                </div>
              ) : (
                <div className="asset-list">
                  {assetBalances.map(([asset, balance]) => (
                    <div className="asset-item" key={asset}>
                      <div className="asset-symbol">{asset.slice(0, 1)}</div>
                      <div className="asset-name">
                        <strong>{asset}</strong>
                        <span>Ledger balance</span>
                      </div>
                      <strong>{balance.toLocaleString("en-US", { maximumFractionDigits: 8 })}</strong>
                    </div>
                  ))}
                </div>
              )}
              <Link href="/plans" className="panel-link">
                Explore investment vaults <ArrowUpRight size={16} />
              </Link>
            </section>
          </div>

          <footer className="investor-footer">
            <span>HELION VAULT</span>
            <span>Investment involves risk. Review all terms before allocating capital.</span>
          </footer>
        </div>
      </section>
    </main>
  );
}

export const instant = false;

