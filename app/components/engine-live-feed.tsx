"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, Radio, RefreshCw, Wifi } from "lucide-react";

type Pair = "BTC-USD" | "ETH-USD" | "SOL-USD" | "BNB-USD";

type MarketData = {
  pair: Pair;
  price: number;
  bid: number;
  ask: number;
  volume: number;
};

const PAIRS: Pair[] = ["BTC-USD", "ETH-USD", "SOL-USD", "BNB-USD"];
const TABS = ["ALL", "FUNDING", "MM", "ROUTER", "RISK"] as const;
type FeedTab = (typeof TABS)[number];

export default function EngineLiveFeed() {
  const [tab, setTab] = useState<FeedTab>("ALL");
  const [markets, setMarkets] = useState<MarketData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      const results = await Promise.all(
        PAIRS.map(async (pair) => {
          const response = await fetch(
            `/api/market?pair=${pair}&interval=3600`,
            { cache: "no-store" }
          );

          if (!response.ok) throw new Error(`${pair} market request failed`);

          const data = await response.json();

          return {
            pair,
            price: Number(data.price),
            bid: Number(data.bid),
            ask: Number(data.ask),
            volume: Number(data.volume),
          };
        })
      );

      setMarkets(results);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Market feed unavailable");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => void refresh(), 15000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const formatPrice = (value: number) =>
    Number.isFinite(value)
      ? value.toLocaleString("en-US", {
          style: "currency",
          currency: "USD",
          maximumFractionDigits: 4,
        })
      : "—";

  return (
    <div className="hv-engine-card">
      <div className="hv-engine-head">
        <div>
          <div className="hv-engine-kicker">
            <Radio size={13} /> HELION-ENGINE · LIVE FEED
          </div>
          <h3>Market intelligence</h3>
        </div>
        <div className="hv-live-label">
          <span className="hv-live-dot" />
          LIVE
        </div>
      </div>

      <div className="hv-engine-tabs" role="tablist" aria-label="Engine feed">
        {TABS.map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={tab === item}
            className={tab === item ? "active" : ""}
            onClick={() => setTab(item)}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="hv-feed-content">
        <div className="hv-feed-status">
          <span><Wifi size={13} /> MARKET DATA</span>
          <button type="button" onClick={() => void refresh()} aria-label="Refresh market data">
            <RefreshCw size={13} />
          </button>
        </div>

        {loading ? (
          <div className="hv-feed-empty">Connecting to market feeds...</div>
        ) : error ? (
          <div className="hv-feed-empty">{error}</div>
        ) : tab === "ALL" || tab === "MM" ? (
          markets.map((market) => (
            <div className="hv-feed-row" key={market.pair}>
              <div className="hv-feed-symbol">
                <Activity size={14} />
                <div>
                  <strong>{market.pair.replace("-USD", "/USD")}</strong>
                  <small>{tab === "MM" ? "Bid / ask observation" : "Market price observation"}</small>
                </div>
              </div>
              <div className="hv-feed-values">
                <strong>{formatPrice(market.price)}</strong>
                <small>
                  {tab === "MM"
                    ? `BID ${formatPrice(market.bid)} · ASK ${formatPrice(market.ask)}`
                    : `24H VOL ${Number.isFinite(market.volume) ? market.volume.toLocaleString("en-US") : "—"}`}
                </small>
              </div>
            </div>
          ))
        ) : (
          <div className="hv-feed-empty">
            {tab === "FUNDING" && "Funding-rate observations will appear here."}
            {tab === "ROUTER" && "Cross-chain liquidity observations will appear here."}
            {tab === "RISK" && "Risk and volatility observations will appear here."}
          </div>
        )}

        <div className="hv-feed-footer">
          <span>PUBLIC MARKET DATA</span>
          <span>15-SECOND REFRESH</span>
        </div>
      </div>
    </div>
  );
}
