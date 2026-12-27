import Link from "next/link";
import {
  ArrowRight,
  Layers3,
  ChartNoAxesCombined,
  Wallet,
  Landmark,
  Clock,
  ShieldCheck,
} from "lucide-react";

export default function Home() {
  return (
    <main className="site-shell">
      <header className="site-header">
        <div className="container nav">
          <Link href="/" className="brand">
            <span className="brand-icon">
              <Layers3 size={25} />
            </span>
            Helion<span className="accent">Vault</span>
          </Link>

          <nav className="nav-links">
            <a href="#platform">Platform</a>
            <a href="#vaults">Vaults</a>
            <a href="#how-it-works">How it works</a>
          </nav>

          <div className="nav-actions">
            <Link href="/login" className="login-link">
              Log in
            </Link>
            <Link href="/register" className="primary-btn">
              Get started <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </header>

      <section className="container hero">
        <div className="hero-copy">
          <div className="eyebrow">
            <span className="status-dot" />
            Digital investment platform
          </div>

          <h1>
            Your gateway to
            <br />
            <span className="accent">investment vaults.</span>
          </h1>

          <p className="hero-description">
            Manage your investment positions, track your
            portfolio and access your vaults from one
            unified financial dashboard.
          </p>

          <div className="hero-actions">
            <Link href="/register" className="primary-btn">
              Create an account <ArrowRight size={18} />
            </Link>

            <a href="#platform" className="secondary-btn">
              Explore platform
            </a>
          </div>
        </div>

        <div className="hero-visual">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="orbit orbit-three" />

          <div className="vault-core">
            <Layers3 size={88} strokeWidth={1.2} />
          </div>

          <div className="visual-caption">
            HELION VAULT
          </div>
        </div>
      </section>

      <section id="platform" className="container section">
        <div className="section-heading">
          <span className="overline">THE PLATFORM</span>
          <h2>One platform. Complete visibility.</h2>
          <p>
            Access your investment activity and account
            information through a unified interface.
          </p>
        </div>

        <div className="feature-grid">
          <article className="feature-card">
            <div className="feature-icon">
              <ChartNoAxesCombined size={26} />
            </div>
            <h3>Portfolio dashboard</h3>
            <p>
              Track your investments, account balances
              and transaction history in one place.
            </p>
          </article>

          <article className="feature-card">
            <div className="feature-icon">
              <Landmark size={26} />
            </div>
            <h3>Investment vaults</h3>
            <p>
              Explore available vaults and review their
              terms before allocating funds.
            </p>
          </article>

          <article className="feature-card">
            <div className="feature-icon">
              <Wallet size={26} />
            </div>
            <h3>Account funding</h3>
            <p>
              Manage deposit and withdrawal requests
              through supported payment methods.
            </p>
          </article>

          <article className="feature-card">
            <div className="feature-icon">
              <Clock size={26} />
            </div>
            <h3>Investment tracking</h3>
            <p>
              Monitor investment dates, maturity
              conditions and reward eligibility.
            </p>
          </article>
        </div>
      </section>

      <section id="vaults" className="container section">
        <div className="vault-banner">
          <div>
            <span className="overline">VAULT ACCESS</span>
            <h2>Explore your investment options.</h2>
            <p>
              Review available vaults and their terms
              from your investor account.
            </p>
          </div>

          <Link href="/register" className="primary-btn">
            Open an account <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      <section
        id="how-it-works"
        className="container section"
      >
        <div className="section-heading">
          <span className="overline">GETTING STARTED</span>
          <h2>How Helion Vault works</h2>
        </div>

        <div className="feature-grid">
          {[
            ["01", "Create an account",
              "Register and complete the required account information."],
            ["02", "Verify your profile",
              "Complete the applicable investor verification requirements."],
            ["03", "Fund your account",
              "Use an available, approved deposit method."],
            ["04", "Choose a vault",
              "Review the investment terms and select an available vault."],
          ].map(([number, title, description]) => (
            <article className="feature-card" key={number}>
              <span className="step-number">{number}</span>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="site-footer">
        <div className="container footer-inner">
          <Link href="/" className="brand">
            <Layers3 size={23} />
            Helion<span className="accent">Vault</span>
          </Link>

          <span className="footer-note">
            <ShieldCheck size={16} />
            Investment platform
          </span>
        </div>

        <div className="container risk-note">
          Investments involve risk, including possible
          loss of principal. Returns are not guaranteed.
        </div>
      </footer>
    </main>
  );
}