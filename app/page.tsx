import Link from "next/link";
import EngineLiveFeed from "./components/engine-live-feed";
import {
  ArrowRight,
  Activity,
  ShieldCheck,
  Wallet,
  Layers3,
  Clock3,
  Network,
  BrainCircuit,
  ChartNoAxesCombined,
  CircleDollarSign,
  LockKeyhole,
  Workflow,
  Database,
  Gauge,
  Radio,
  ArrowDownToLine,
  Landmark,
  RefreshCw,
  FileCheck2,
  Server,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
} from "lucide-react";

const strategies = [
  {
    number: "01",
    weight: "35%",
    name: "Funding-Rate & Basis Arbitrage Bot",
    icon: ChartNoAxesCombined,
    description:
      "Captures positive funding-rate spreads between perpetual futures and spot markets while identifying pricing inefficiencies across trading venues.",
    details: [
      "Continuous perpetual funding-rate monitoring",
      "Spot and perpetual basis analysis",
      "Cross-exchange spread and liquidity analysis",
      "Execution-cost and funding-settlement optimization",
    ],
  },
  {
    number: "02",
    weight: "30%",
    name: "Statistical Market-Making Bot",
    icon: Activity,
    description:
      "Uses quantitative order-book analysis to place dual-sided limit orders around the market mid-price, targeting maker rebates and bid-ask spreads.",
    details: [
      "Order-book imbalance analysis",
      "Dynamic bid-ask spread calculation",
      "Two-sided liquidity provision",
      "Volatility-adjusted quoting",
    ],
  },
  {
    number: "03",
    weight: "20%",
    name: "Cross-Chain Liquidity & Peg Router",
    icon: Network,
    description:
      "Monitors stablecoin markets and routes liquidity across supported networks to identify peg dislocations, liquidity differences and lending demand.",
    details: [
      "USDT liquidity monitoring across six networks",
      "Stablecoin peg-dislocation detection",
      "Cross-chain settlement-cost analysis",
      "Liquidity and lending-demand monitoring",
    ],
  },
  {
    number: "04",
    weight: "15%",
    name: "Volatility Regime & Risk Sentinel",
    icon: ShieldCheck,
    description:
      "Monitors volatility regimes, liquidity stress and market dislocations while managing exposure and preserving treasury reserves.",
    details: [
      "Real-time volatility regime monitoring",
      "Liquidation-cascade detection",
      "Stablecoin depeg monitoring",
      "Dynamic position-size and reserve controls",
    ],
  },
];

const pipeline = [
  {
    number: "01",
    name: "Signal Ingestion",
    description:
      "Aggregates normalized Level 2 order-book snapshots, perpetual funding intervals, on-chain stablecoin flow alerts and gas estimates across six networks. Filters anomalous wick prints and stale venue feeds.",
    icon: Radio,
  },
  {
    number: "02",
    name: "Model Inference",
    description:
      "Evaluates cross-exchange bid-ask divergence, realized volatility, funding-rate spreads, order-book imbalance and stablecoin mint-and-burn activity against quantitative strategy models.",
    icon: BrainCircuit,
  },
  {
    number: "03",
    name: "Order Execution",
    description:
      "Coordinates strategy execution across perpetual futures, spot order books and stablecoin liquidity venues, applying execution parameters, position sizing and risk controls.",
    icon: Workflow,
  },
  {
    number: "04",
    name: "Settlement & Audit",
    description:
      "Tracks execution fills, fees, funding payments and settlement events while reconciling treasury balances and maintaining an auditable financial record.",
    icon: FileCheck2,
  },
];

const security = [
  {
    title: "3-of-5 MPC Quorum Custody",
    tag: "MPC QUORUM",
    icon: LockKeyhole,
    description:
      "Multi-party computation custody distributes signing authority across five independent key shares and requires a three-share quorum for authorized treasury operations.",
  },
  {
    title: "Trade-Only Exchange Sub-Accounts",
    tag: "TRADE-ONLY",
    icon: Server,
    description:
      "Exchange sub-accounts use restricted trading permissions to separate strategy execution authority from withdrawal and custody authority.",
  },
  {
    title: "Withdrawal Timelocks & Whitelisting",
    tag: "WITHDRAWAL SECURITY",
    icon: Clock3,
    description:
      "Withdrawal destinations are controlled through address whitelisting, security checks and timelock review procedures before funds can be released.",
  },
  {
    title: "Segregated Reserves & Hot-Wallet Caps",
    tag: "TREASURY CONTROL",
    icon: Database,
    description:
      "Treasury reserves are separated from operational liquidity, with defined hot-wallet exposure limits and reserve monitoring.",
  },
];

const faqs = [
  {
    question: "How are the 1.5% daily rewards distributed?",
    answer:
      "Helion Vault calculates rewards at 1.5% per completed 24-hour investment cycle. Unclaimed rewards remain in the investment and compound into the next cycle. Investors can claim accrued rewards every 24 hours, transferring them to their available earnings balance.",
  },
  {
    question: "How long is my investment principal locked?",
    answer:
      "Each investment has a seven-day principal lock measured from its start time. Once the investment reaches maturity, you can submit a separate principal withdrawal request. A request is subject to the platform's approval and settlement process.",
  },
  {
    question: "Is claiming a reward the same as withdrawing my investment?",
    answer:
      "No. Claiming transfers accrued rewards into your available earnings balance. It does not release your invested principal. Principal withdrawal is a separate request and is only available after the seven-day lock has ended.",
  },
  {
    question: "Which funding methods are available?",
    answer: "Fund using USDT across TRC20, ERC20, BEP20, Arbitrum, Polygon and Solana, or use bank wire and card settlement.",
  },
  {
    question: "How does Helion Vault protect my account?",
    answer: "Helion Vault uses a layered security architecture combining 3-of-5 MPC quorum custody, trade-only exchange sub-accounts, withdrawal timelocks and whitelisting, and segregated reserves with hot-wallet caps.",
  },
  {
    question: "Are automated trading strategies currently executing trades?",
    answer:
      "The strategy descriptions on this page explain the intended quantitative architecture. A strategy description or market signal does not mean a trade has been executed. Only verified execution records and transaction history can establish that an external trade or settlement occurred.",
  },
  {
    question: "Can I withdraw my principal before maturity?",
    answer:
      "The standard investment term has a seven-day principal lock. Principal withdrawal becomes eligible after maturity and is processed separately from reward claims.",
  },
  {
    question: "Where can I track my investments?",
    answer:
      "After signing in, the investor dashboard is intended to show your investment positions, balances, reward accruals, claim history, deposits and withdrawal requests.",
  },
];

export default function Home() {
  return (
    <main className="hv-home">
      <header className="hv-nav">
        <div className="hv-nav-inner">
          <Link href="/" className="hv-logo" aria-label="Helion Vault home">
            <span>helion</span><b>.vault</b>
          </Link>

          <nav className="hv-nav-links" aria-label="Main navigation">
            <a href="#platform">Platform</a>
            <a href="#strategies">Strategies</a>
            <a href="#security">Security</a>
            <a href="#faq">FAQ</a>
          </nav>

          <div className="hv-nav-actions">
            <div className="hv-language" aria-label="Language">
              <span className="selected">EN</span>
              <span className="unavailable" title="Spanish translation coming soon">ES</span>
            </div>
            <Link href="/register" className="hv-button hv-button-small">
              Create Account <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </header>

      <section className="hv-hero" id="platform">
        <div className="hv-hero-grid" />
        <div className="hv-container hv-hero-content">
          <div className="hv-hero-copy">
            <div className="hv-kicker"><span className="hv-pulse" />helion-engine · v2.4 · automated treasury</div>

            <h1>Algorithmic liquidity vaults<br /><span>powered by autonomous AI trading bots.</span></h1>

            <p className="hv-hero-description">Deploy USDT across six chains, bank wire, or card. Delta-neutral execution engines target 1.5% daily rewards, claimable every 24 hours with a 7-day principal lock.</p>

            <div className="hv-hero-facts">
              <div>
                <strong>1.5%</strong>
                <span>Configured reward rate / 24h</span>
              </div>
              <div>
                <strong>7 days</strong>
                <span>Principal lock period</span>
              </div>
              <div>
                <strong>24h</strong>
                <span>Reward calculation cycle</span>
              </div>
            </div>

            <div className="hv-hero-actions">
              <Link href="/register" className="hv-button">
                Create Account <ArrowRight size={17} />
              </Link>
              <Link href="/dashboard" className="hv-button hv-button-outline">
                Launch Dashboard
              </Link>
            </div>

            <Link href="/login" className="hv-signin">
              Already have an account? Sign in <ChevronRight size={14} />
            </Link>
          </div>

          <EngineLiveFeed />
        </div>
      </section>

      <section className="hv-metrics">
        <div className="hv-container hv-metrics-grid">
          <article>
            <span className="hv-metric-label">REWARD RATE</span>
            <strong>1.50%</strong>
            <small>Per completed 24-hour period</small>
          </article>
          <article>
            <span className="hv-metric-label">PRINCIPAL LOCK</span>
            <strong>7 Days</strong>
            <small>Per investment position</small>
          </article>
          <article>
            <span className="hv-metric-label">REWARD CYCLE</span>
            <strong>24 Hours</strong>
            <small>Unclaimed rewards compound</small>
          </article>
          <article>
            <span className="hv-metric-label">FUNDING RAILS</span>
            <strong>8 Rails</strong>
            <small>6 USDT Chains · Bank Wire · Card</small>
          </article>
        </div>
      </section>

      <section className="hv-section hv-how" id="how-it-works">
        <div className="hv-container">
          <div className="hv-section-heading">
            <span className="hv-overline">THE INVESTMENT LIFECYCLE</span>
            <h2>How the platform works</h2>
            <p>
              Every investment follows a transparent lifecycle, from
              funding and allocation through reward accrual, claiming
              and principal withdrawal.
            </p>
          </div>

          <div className="hv-lifecycle">
            <article className="hv-lifecycle-card">
              <span className="hv-step">01 / FUND</span>
              <div className="hv-icon-box"><Wallet /></div>
              <h3>Fund your account</h3>
              <p>
                Add funds using a deposit method and network that are
                enabled for your account. Each verified deposit should
                be reflected in your account ledger.
              </p>
              <div className="hv-mini-note">Deposit verification before allocation</div>
            </article>

            <div className="hv-flow-arrow"><ArrowRight /></div>

            <article className="hv-lifecycle-card">
              <span className="hv-step">02 / ALLOCATE</span>
              <div className="hv-icon-box"><Layers3 /></div>
              <h3>Allocate capital to a vault</h3>
              <p>
                Choose an available investment option, review its terms
                and allocate eligible account funds. Every investment
                has its own start time and maturity timer.
              </p>
              <div className="hv-mini-note">Independent investment record</div>
            </article>

            <div className="hv-flow-arrow"><ArrowRight /></div>

            <article className="hv-lifecycle-card">
              <span className="hv-step">03 / ACCRUE</span>
              <div className="hv-icon-box"><RefreshCw /></div>
              <h3>Accrue and compound rewards</h3>
              <p>
                The configured 1.5% reward calculation applies after
                each completed 24-hour period. Unclaimed rewards remain
                invested and compound into the next calculation.
              </p>
              <div className="hv-mini-note">24-hour reward cycle</div>
            </article>

            <div className="hv-flow-arrow"><ArrowRight /></div>

            <article className="hv-lifecycle-card">
              <span className="hv-step">04 / CLAIM & RELEASE</span>
              <div className="hv-icon-box"><ArrowDownToLine /></div>
              <h3>Claim rewards or request principal</h3>
              <p>
                Claiming moves accrued rewards to your available earnings
                balance. Principal remains locked for seven days and
                requires a separate withdrawal request after maturity.
              </p>
              <div className="hv-mini-note">Separate claims and withdrawals</div>
            </article>
          </div>

          <div className="hv-important-note">
            <ShieldCheck size={19} />
            <p>
              <strong>Two separate operations:</strong> claiming rewards
              does not withdraw your invested principal. Principal
              withdrawal is subject to maturity, review and approval.
            </p>
          </div>
        </div>
      </section>

      <section className="hv-section hv-funding">
        <div className="hv-container hv-funding-layout">
          <div>
            <span className="hv-overline">FUNDING INFRASTRUCTURE</span>
            <h2>Funding options designed around your account.</h2>
            <p>Deploy USDT across six blockchain networks, bank wire and card settlement through the Helion Vault funding infrastructure.</p>
            <div className="hv-funding-note">
              <AlertTriangle size={17} />
              <span>
                Do not send funds until the authenticated deposit
                screen provides a verified destination and instructions.
              </span>
            </div>
          </div>

          <div className="hv-rail-panel">
            <div className="hv-rail-heading">
              <Landmark size={19} />
              <strong>Multi-Chain Funding Rails</strong>
            </div>
            <div className="hv-rail-list">
              {[
                ["USDT · TRC20", "Tron"],
                ["USDT · ERC20", "Ethereum"],
                ["USDT · BEP20", "BNB Chain"],
                ["USDT · Arbitrum", "Arbitrum One"],
                ["USDT · Polygon", "Polygon PoS"],
                ["USDT · Solana", "Solana SPL"],
                ["Bank transfer", "ACH / SEPA / SWIFT"],
                ["Card settlement", "Subject to provider"],
              ].map(([name, network]) => (
                <div className="hv-rail" key={name}>
                  <span><CircleDollarSign size={16} /> {name}</span>
                  <small>{network}</small>
                </div>
              ))}
            </div>
            <p className="hv-rail-disclaimer">Six USDT networks, bank transfer and card settlement.</p>
          </div>
        </div>
      </section>

      <section className="hv-section hv-strategies" id="strategies">
        <div className="hv-container">
          <div className="hv-section-heading">
            <span className="hv-overline">QUANTITATIVE STRATEGY ARCHITECTURE</span>
            <h2>Four specialized strategy models.</h2>
            <p>Four specialized AI trading models operate across perpetual futures, spot order books and stablecoin liquidity venues, with dedicated quantitative risk management.</p>
          </div>

          <div className="hv-strategy-grid">
            {strategies.map((strategy) => {
              const Icon = strategy.icon;
              return (
                <article className="hv-strategy-card" key={strategy.number}>
                  <div className="hv-strategy-top">
                    <span>{strategy.number} / MODEL</span>
                    <strong>{strategy.weight}</strong>
                  </div>
                  <div className="hv-icon-box"><Icon /></div>
                  <h3>{strategy.name}</h3>
                  <p>{strategy.description}</p>
                  <ul>
                    {strategy.details.map((detail) => (
                      <li key={detail}><CheckCircle2 size={14} /> {detail}</li>
                    ))}
                  </ul>
                  <span className="hv-design-tag">AI EXECUTION MODEL</span>
                </article>
              );
            })}
          </div>
          <p className="hv-allocation-note">Strategy allocation: 35% Funding-Rate & Basis Arbitrage · 30% Statistical Market-Making · 20% Cross-Chain Liquidity & Peg Router · 15% Volatility Regime & Risk Sentinel.</p>
        </div>
      </section>

      <section className="hv-section hv-pipeline">
        <div className="hv-container">
          <div className="hv-section-heading">
            <span className="hv-overline">SYSTEM ARCHITECTURE</span>
            <h2>Execution pipeline & quantitative controls.</h2>
            <p>
              A structured pipeline separates data collection,
              model evaluation, execution permissions and financial
              recordkeeping.
            </p>
          </div>

          <div className="hv-pipeline-tabs">
            {pipeline.map((item, index) => (
              <div className={index === 0 ? "active" : ""} key={item.number}>
                <span>{item.number}</span> {item.name}
              </div>
            ))}
          </div>

          <div className="hv-pipeline-grid">
            {pipeline.map((item) => {
              const Icon = item.icon;
              return (
                <article className="hv-pipeline-card" key={item.number}>
                  <div className="hv-pipeline-icon"><Icon /></div>
                  <span>{item.number}</span>
                  <h3>{item.name}</h3>
                  <p>{item.description}</p>
                </article>
              );
            })}
          </div>

          <div className="hv-control-strip">
            <div><Gauge /><span>Risk threshold evaluation</span></div>
            <div><Database /><span>Auditable ledger records</span></div>
            <div><FileCheck2 /><span>Settlement reconciliation</span></div>
          </div>
        </div>
      </section>

      <section className="hv-section hv-security" id="security">
        <div className="hv-container">
          <div className="hv-section-heading">
            <span className="hv-overline">SECURITY ARCHITECTURE</span>
            <h2>Defence-in-depth security architecture.</h2>
            <p>Protecting digital assets requires layered custody, restricted execution permissions, withdrawal protection and treasury reserve management.</p>
          </div>

          <div className="hv-security-grid">
            {security.map((item) => {
              const Icon = item.icon;
              return (
                <article className="hv-security-card" key={item.title}>
                  <div className="hv-security-card-top">
                    <div className="hv-icon-box"><Icon /></div>
                    <span>{item.tag}</span>
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="hv-section hv-faq" id="faq">
        <div className="hv-container hv-faq-layout">
          <div className="hv-section-heading">
            <span className="hv-overline">HELP CENTER</span>
            <h2>Frequently asked questions.</h2>
            <p>
              Understand how investment periods, rewards, funding
              and principal withdrawals work before getting started.
            </p>
            <Link href="/register" className="hv-text-link">
              Create your account <ArrowRight size={15} />
            </Link>
          </div>

          <div className="hv-faq-list">
            {faqs.map((faq) => (
              <details className="hv-faq-item" key={faq.question}>
                <summary>
                  {faq.question}
                  <ChevronRight size={17} />
                </summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <footer className="hv-footer">
        <div className="hv-container">
          <div className="hv-footer-main">
            <div>
              <Link href="/" className="hv-logo">
                <span>helion</span><b>.vault</b>
              </Link>
              <p>
                Digital-asset investment management and market
                intelligence infrastructure.
              </p>
            </div>

            <div className="hv-footer-links">
              <Link href="/login">Sign in</Link>
              <Link href="/register">Create account</Link>
              <Link href="/dashboard">Investor dashboard</Link>
              <a href="#how-it-works">How it works</a>
              <a href="#security">Security</a>
              <a href="#faq">FAQs</a>
            </div>
          </div>

          <div className="hv-footer-bottom">
            <span>© {2026} Helion Vault</span>
            <span>
              <ShieldCheck size={14} /> Investment involves risk.
              Rewards are subject to platform terms and conditions.
            </span>
          </div>
          <p className="hv-risk-disclosure">
            Digital-asset investments involve substantial risk,
            including possible loss of principal. The configured
            reward rate is not a guarantee of future performance.
            Strategy descriptions do not constitute evidence of
            executed trades or realized profits.
          </p>
        </div>
      </footer>
    </main>
  );
}



