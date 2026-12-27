"use client";

import { useEffect, useRef, useState } from "react";
import {
  createChart,
  CandlestickSeries,
  HistogramSeries,
  ColorType,
  type IChartApi,
  type ISeriesApi,
  type Time,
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

type Trade = {
  id: string;
  pair: string;
  side: "BUY" | "SELL";
  price: number;
  quantity: number;
  time: string;
};

const PAIRS = ["BTC-USD", "ETH-USD", "SOL-USD", "BNB-USD"];

const TIMEFRAMES = [
  { label: "1m", value: 60 },
  { label: "5m", value: 300 },
  { label: "15m", value: 900 },
  { label: "1H", value: 3600 },
  { label: "6H", value: 21600 },
  { label: "1D", value: 86400 },
];

const usd = (n: number) =>
  n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  });

export default function TerminalPage() {
  const chartContainer = useRef<HTMLDivElement>(null);
  const chart = useRef<IChartApi | null>(null);
  const candles = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const volume = useRef<ISeriesApi<"Histogram"> | null>(null);

  const [pair, setPair] = useState("BTC-USD");
  const [interval, setIntervalValue] = useState(300);
  const [market, setMarket] = useState<Market | null>(null);
  const [error, setError] = useState("");
  const [side, setSide] = useState<"BUY" | "SELL">("BUY");
  const [amount, setAmount] = useState("100");
  const [cash, setCash] = useState(10000);
  const [holdings, setHoldings] = useState<Record<string, number>>({});
  const [trades, setTrades] = useState<Trade[]>([]);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!chartContainer.current) return;

    const instance = createChart(chartContainer.current, {
      autoSize: true,
      layout: {
        background: {
          type: ColorType.Solid,
          color: "#0b1220",
        },
        textColor: "#a4b2c7",
      },
      grid: {
        vertLines: { color: "#182438" },
        horzLines: { color: "#182438" },
      },
      timeScale: {
        timeVisible: true,
        secondsVisible: false,
      },
      rightPriceScale: {
        borderColor: "#263449",
      },
    });

    const candleSeries = instance.addSeries(CandlestickSeries, {
      upColor: "#16c784",
      downColor: "#ea3943",
      borderVisible: false,
      wickUpColor: "#16c784",
      wickDownColor: "#ea3943",
    });

    candleSeries.priceScale().applyOptions({
      scaleMargins: { top: 0.08, bottom: 0.25 },
    });

    const volumeSeries = instance.addSeries(HistogramSeries, {
      priceFormat: { type: "volume" },
      priceScaleId: "volume",
    });

    volumeSeries.priceScale().applyOptions({
      scaleMargins: { top: 0.8, bottom: 0 },
    });

    chart.current = instance;
    candles.current = candleSeries;
    volume.current = volumeSeries;

    return () => {
      instance.remove();
      chart.current = null;
      candles.current = null;
      volume.current = null;
    };
  }, []);

  useEffect(() => {
    let active = true;
    let firstLoad = true;
    let fetching = false;

    setMarket(null);
    setError("");
    candles.current?.setData([]);
    volume.current?.setData([]);

    async function loadMarket() {
      if (fetching) return;
      fetching = true;

      try {
        const response = await fetch(
          `/api/market?pair=${pair}&granularity=${interval}`,
          { cache: "no-store" }
        );

        if (!response.ok) throw new Error("Market feed unavailable");

        const data: Market = await response.json();

        if (!active) return;

        setMarket(data);
        setError("");

        candles.current?.setData(
          data.candles.map((c) => ({
            time: c.time as Time,
            open: c.open,
            high: c.high,
            low: c.low,
            close: c.close,
          }))
        );

        volume.current?.setData(
          data.candles.map((c) => ({
            time: c.time as Time,
            value: c.volume,
            color:
              c.close >= c.open
                ? "rgba(22,199,132,0.45)"
                : "rgba(234,57,67,0.45)",
          }))
        );

        if (firstLoad) {
          chart.current?.timeScale().fitContent();
          firstLoad = false;
        }
      } catch {
        if (active) {
          setError("Market feed unavailable. Retrying...");
          setMarket(null);
        }
      } finally {
        fetching = false;
      }
    }

    void loadMarket();

    const timer = window.setInterval(loadMarket, 15000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [pair, interval]);

  function executeTrade() {
    if (!market || market.pair !== pair || error) {
      setNotice("Wait for the market price to load.");
      return;
    }

    const value = Number(amount);

    if (!Number.isFinite(value) || value <= 0) {
      setNotice("Enter a valid USD amount.");
      return;
    }

    const price = side === "BUY" ? market.ask : market.bid;

    if (!Number.isFinite(price) || price <= 0) {
      setNotice("A valid market price is unavailable.");
      return;
    }

    const quantity = value / price;
    const owned = holdings[pair] || 0;

    if (side === "BUY" && value > cash) {
      setNotice("Insufficient paper USD balance.");
      return;
    }

    if (side === "SELL" && quantity > owned) {
      setNotice("Insufficient simulated asset holdings.");
      return;
    }

    setCash((prev) => prev + (side === "BUY" ? -value : value));

    setHoldings((prev) => ({
      ...prev,
      [pair]: owned + (side === "BUY" ? quantity : -quantity),
    }));

    setTrades((prev) => [
      {
        id: crypto.randomUUID(),
        pair,
        side,
        price,
        quantity,
        time: new Date().toLocaleTimeString(),
      },
      ...prev,
    ]);

    setNotice(`${side} paper order executed.`);
  }

  const asset = pair.split("-")[0];
  const currentHolding = holdings[pair] || 0;

  return (
    <main className="terminal">
      <header className="terminal-header">
        <div>
          <p className="terminal-eyebrow">HELION VAULT</p>
          <h1>Trading Terminal</h1>
        </div>
        <span className="paper-badge">Paper Trading</span>
      </header>

      <section className="terminal-market">
        <div>
          <label htmlFor="pair">Trading pair</label>
          <select
            id="pair"
            value={pair}
            onChange={(e) => {
              setPair(e.target.value);
              setNotice("");
            }}
          >
            {PAIRS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div>
          <small>Market price</small>
          <h2>{market ? usd(market.price) : "Loading..."}</h2>
        </div>

        <div>
          <small>Bid</small>
          <strong className="positive">
            {market ? usd(market.bid) : "â€”"}
          </strong>
        </div>

        <div>
          <small>Ask</small>
          <strong className="negative">
            {market ? usd(market.ask) : "â€”"}
          </strong>
        </div>
      </section>

      <div className="terminal-workspace">
        <section className="chart-panel">
          <div className="chart-toolbar">
            <strong>{pair} Â· Candles</strong>
            <div className="timeframes">
              {TIMEFRAMES.map((tf) => (
                <button
                  key={tf.value}
                  className={interval === tf.value ? "selected" : ""}
                  onClick={() => setIntervalValue(tf.value)}
                >
                  {tf.label}
                </button>
              ))}
            </div>
          </div>

          {error && <p className="negative">{error}</p>}

          <div ref={chartContainer} className="market-chart" />
        </section>

        <aside className="order-panel">
          <h3>Paper order</h3>

          <div className="side-buttons">
            <button
              className={side === "BUY" ? "buy active" : "buy"}
              onClick={() => setSide("BUY")}
            >
              Buy
            </button>
            <button
              className={side === "SELL" ? "sell active" : "sell"}
              onClick={() => setSide("SELL")}
            >
              Sell
            </button>
          </div>

          <div className="order-info">
            <small>Available paper USD</small>
            <strong>{usd(cash)}</strong>
          </div>

          <div className="order-info">
            <small>Available {asset}</small>
            <strong>{currentHolding.toFixed(8)}</strong>
          </div>

          <label htmlFor="amount">Order value (USD)</label>
          <input
            id="amount"
            type="number"
            min="0"
            step="any"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />

          <p className="muted">
            Estimated quantity:{" "}
            {market && Number(amount) > 0
              ? (
                  Number(amount) /
                  (side === "BUY" ? market.ask : market.bid)
                ).toFixed(8)
              : "0"}{" "}
            {asset}
          </p>

          <button
            className={side === "BUY" ? "execute buy" : "execute sell"}
            onClick={executeTrade}
            disabled={!market}
          >
            {side === "BUY" ? "Buy" : "Sell"} {asset}
          </button>

          {notice && <p className="muted">{notice}</p>}

          <p className="muted">
            Simulation only. No real funds are used.
          </p>
        </aside>
      </div>

      <section className="history-panel">
        <h3>Recent paper trades</h3>

        {trades.length === 0 ? (
          <p className="muted">No trades executed yet.</p>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Pair</th>
                  <th>Side</th>
                  <th>Price</th>
                  <th>Quantity</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {trades.map((trade) => (
                  <tr key={trade.id}>
                    <td>{trade.pair}</td>
                    <td className={trade.side === "BUY" ? "positive" : "negative"}>
                      {trade.side}
                    </td>
                    <td>{usd(trade.price)}</td>
                    <td>{trade.quantity.toFixed(8)}</td>
                    <td>{trade.time}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}