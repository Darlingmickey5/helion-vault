"use client";

import { useEffect, useRef, useState } from "react";
import {
  createChart,
  CandlestickSeries,
  HistogramSeries,
  type IChartApi,
  type UTCTimestamp,
} from "lightweight-charts";
import "./terminal.css";

type Candle = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

type Market = {
  pair: string;
  price: number;
  bid: number;
  ask: number;
  volume: number;
  candles: Candle[];
};

type StrategyEvent = {
  id: string;
  pair: string;
  title: string;
  strategy: string;
  time: number;
};

const PAIRS = ["BTC-USD", "ETH-USD", "SOL-USD", "BNB-USD"];

const INTERVALS = [
  { label: "1m", value: 60 },
  { label: "5m", value: 300 },
  { label: "15m", value: 900 },
  { label: "1H", value: 3600 },
  { label: "6H", value: 21600 },
  { label: "1D", value: 86400 },
];

const usd = (value: number) =>
  Number.isFinite(value)
    ? value.toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 2,
      })
    : "—";

function normalizeMarket(data: any, pair: string): Market {
  const raw = data?.data ?? data;

  const candles: Candle[] = (raw.candles ?? [])
    .map((c: any) => {
      if (Array.isArray(c)) {
        return {
          time: Number(c[0]),
          low: Number(c[1]),
          high: Number(c[2]),
          open: Number(c[3]),
          close: Number(c[4]),
          volume: Number(c[5]),
        };
      }

      return {
        time: Number(c.time ?? c.timestamp),
        open: Number(c.open),
        high: Number(c.high),
        low: Number(c.low),
        close: Number(c.close),
        volume: Number(c.volume ?? 0),
      };
    })
    .filter((c: Candle) =>
      [c.time, c.open, c.high, c.low, c.close]
        .every(Number.isFinite)
    )
    .map((c: Candle) => ({
      ...c,
      time: c.time > 1e12 ? Math.floor(c.time / 1000) : c.time,
    }))
    .sort((a: Candle, b: Candle) => a.time - b.time);

  return {
    pair,
    price: Number(raw.price ?? candles.at(-1)?.close ?? NaN),
    bid: Number(raw.bid ?? NaN),
    ask: Number(raw.ask ?? NaN),
    volume: Number(raw.volume ?? NaN),
    candles,
  };
}

async function fetchMarket(
  pair: string,
  interval: number,
  signal: AbortSignal
) {
  const params = new URLSearchParams({
    pair,
    interval: String(interval),
  });

  const response = await fetch("/api/market?" + params, {
    cache: "no-store",
    signal,
  });

  if (!response.ok) {
    throw new Error("Market data unavailable");
  }

  return normalizeMarket(await response.json(), pair);
}

export default function TerminalPage() {
  const [pair, setPair] = useState("BTC-USD");
  const [interval, setIntervalValue] = useState(3600);
  const [market, setMarket] = useState<Market | null>(null);
  const [watchlist, setWatchlist] =
    useState<Record<string, number>>({});
  const [events, setEvents] = useState<StrategyEvent[]>([]);
  const [status, setStatus] = useState("Connecting");
  const [signal, setSignal] = useState("Awaiting market data");
  const [volatility, setVolatility] = useState<number | null>(null);

  const chartContainer = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<any>(null);
  const volumeRef = useRef<any>(null);
  const previousSignal = useRef("");
  const fittedPair = useRef("");

  useEffect(() => {
    if (!chartContainer.current) return;

    const chart = createChart(chartContainer.current, {
      autoSize: true,
      height: 380,
      layout: {
        background: { color: "#0b1220" },
        textColor: "#a7b4c9",
      },
      grid: {
        vertLines: { color: "#172236" },
        horzLines: { color: "#172236" },
      },
      rightPriceScale: { borderColor: "#26344a" },
      timeScale: {
        borderColor: "#26344a",
        timeVisible: true,
      },
    });

    const candles = chart.addSeries(CandlestickSeries, {
      upColor: "#16c79a",
      downColor: "#f05b73",
      borderVisible: false,
      wickUpColor: "#16c79a",
      wickDownColor: "#f05b73",
    });

    const volume = chart.addSeries(HistogramSeries, {
      priceFormat: { type: "volume" },
      priceScaleId: "volume",
    });

    chart.priceScale("volume").applyOptions({
      scaleMargins: { top: 0.82, bottom: 0 },
    });

    chartRef.current = chart;
    seriesRef.current = candles;
    volumeRef.current = volume;

    return () => {
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
      volumeRef.current = null;
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let busy = false;

    previousSignal.current = "";
    fittedPair.current = "";
    setMarket(null);
    setSignal("Awaiting market data");
    setVolatility(null);
    setStatus("Connecting");

    async function refresh() {
      if (busy) return;
      busy = true;

      try {
        const data = await fetchMarket(
          pair, interval, controller.signal
        );

        if (controller.signal.aborted) return;

        setMarket(data);
        setStatus("Live");

        const unique = new Map<number, Candle>();
        for (const c of data.candles) unique.set(c.time, c);
        const candles = Array.from(unique.values())
          .sort((a, b) => a.time - b.time);

        seriesRef.current?.setData(
          candles.map(c => ({
            time: c.time as UTCTimestamp,
            open: c.open,
            high: c.high,
            low: c.low,
            close: c.close,
          }))
        );

        volumeRef.current?.setData(
          candles.map(c => ({
            time: c.time as UTCTimestamp,
            value: c.volume,
            color: c.close >= c.open
              ? "#16c79a66" : "#f05b7366",
          }))
        );

        if (fittedPair.current !== pair + interval) {
          chartRef.current?.timeScale().fitContent();
          fittedPair.current = pair + interval;
        }

        // Use completed candles for the monitoring signal.
        const completed = candles.filter(
          c => c.time + interval <= Date.now() / 1000
        );

        if (completed.length >= 20) {
          const recent = completed.slice(-20);
          const average = recent.reduce(
            (sum, c) => sum + c.close, 0
          ) / recent.length;

          const last = recent[recent.length - 1];
          const range = last.close > 0
            ? ((last.high - last.low) / last.close) * 100
            : 0;

          const direction = last.close > average
            ? "Above moving average"
            : last.close < average
              ? "Below moving average"
              : "At moving average";

          setSignal(direction);
          setVolatility(range);

          if (previousSignal.current !== direction) {
            previousSignal.current = direction;

            const event: StrategyEvent = {
              id: pair + "-" + interval + "-" + last.time,
              pair,
              title: direction,
              strategy: "Momentum Intelligence",
              time: last.time,
            };

            setEvents(old => [
              event,
              ...old.filter(e => e.id !== event.id),
            ].slice(0, 12));
          }
        }
      } catch {
        if (!controller.signal.aborted) {
          setStatus("Feed unavailable");
        }
      } finally {
        busy = false;
      }
    }

    refresh();
    const timer = window.setInterval(refresh, 15000);

    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [pair, interval]);

  useEffect(() => {
    const controller = new AbortController();

    async function refreshWatchlist() {
      const results = await Promise.allSettled(
        PAIRS.map(p => fetchMarket(p, 3600, controller.signal))
      );

      if (controller.signal.aborted) return;

      const prices: Record<string, number> = {};

      results.forEach(result => {
        if (result.status === "fulfilled") {
          prices[result.value.pair] = result.value.price;
        }
      });

      setWatchlist(prices);
    }

    refreshWatchlist();
    const timer = window.setInterval(refreshWatchlist, 30000);

    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, []);

  return (
    <main className="hv-terminal">
      <header className="hv-header">
        <div>
          <div className="hv-eyebrow">HELION VAULT</div>
          <h1>Helion AI Terminal</h1>
          <p>Intelligent Market Monitoring · Vault Management</p>
        </div>
        <span className="hv-status">{status}</span>
      </header>

      <div className="hv-layout">
        <aside className="hv-panel hv-watchlist">
          <h2>Market watchlist</h2>

          {PAIRS.map(p => (
            <button
              key={p}
              className={"hv-watch " + (pair === p ? "active" : "")}
              onClick={() => setPair(p)}
            >
              <strong>{p.replace("-", "/")}</strong>
              <span>{usd(watchlist[p])}</span>
            </button>
          ))}
        </aside>

        <section className="hv-panel hv-chart-panel">
          <div className="hv-market-head">
            <div>
              <h2>{pair.replace("-", "/")}</h2>
              <div className="hv-price">
                {usd(market?.price ?? NaN)}
              </div>
            </div>
            <span className="hv-muted">Market chart</span>
          </div>

          <div className="hv-intervals">
            {INTERVALS.map(item => (
              <button
                key={item.value}
                className={interval === item.value ? "active" : ""}
                onClick={() => setIntervalValue(item.value)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="hv-chart" ref={chartContainer} />

          <div className="hv-market-stats">
            <div><small>Bid</small>{usd(market?.bid ?? NaN)}</div>
            <div><small>Ask</small>{usd(market?.ask ?? NaN)}</div>
            <div>
              <small>Volume</small>
              {Number.isFinite(market?.volume)
                ? market!.volume.toLocaleString()
                : "—"}
            </div>
          </div>
        </section>

        <aside className="hv-panel hv-vault">
          <div className="hv-eyebrow">INVESTMENT SYSTEM</div>
          <h2>Investment Vault</h2>

          <div className="hv-rate">
            <strong>1.5%</strong>
            <span>Reward rate per 24 hours</span>
          </div>

          <div className="hv-detail">
            <span>Capital lock</span><b>7 days</b>
          </div>
          <div className="hv-detail">
            <span>Compounding</span><b>Unclaimed rewards</b>
          </div>

          <hr />

          <div className="hv-detail">
            <span>Invested principal</span><b>—</b>
          </div>
          <div className="hv-detail">
            <span>Claimable rewards</span><b>—</b>
          </div>
          <div className="hv-detail">
            <span>Claimed earnings</span><b>—</b>
          </div>

          <button className="hv-primary" disabled>
            Invest capital
          </button>
          <button className="hv-secondary" disabled>
            Claim rewards
          </button>

          <p className="hv-note">
            Investment actions will activate when the vault
            account and ledger workflows are connected.
          </p>
        </aside>

        <section className="hv-panel hv-intelligence">
          <div className="hv-eyebrow">HELION AI</div>
          <h2>Strategy Intelligence</h2>

          <div className="hv-detail">
            <span>Momentum monitor</span>
            <b>{signal}</b>
          </div>
          <div className="hv-detail">
            <span>Latest candle range</span>
            <b>
              {volatility === null
                ? "—"
                : volatility.toFixed(2) + "%"}
            </b>
          </div>

          <p className="hv-note">
            Market signals are calculated from actual candle data.
            They do not represent executed trades or realized profit.
          </p>
        </section>

        <section className="hv-panel hv-events">
          <h2>Strategy Event Feed</h2>

          {events.length === 0 ? (
            <p className="hv-note">
              Waiting for market monitoring events.
            </p>
          ) : events.map(event => (
            <div className="hv-event" key={event.id}>
              <div>
                <strong>
                  {event.pair.replace("-", "/")} · {event.title}
                </strong>
                <small>{event.strategy}</small>
              </div>
              <time>
                {new Date(event.time * 1000).toLocaleTimeString()}
              </time>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}
