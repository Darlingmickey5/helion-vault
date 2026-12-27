import { NextRequest, NextResponse } from "next/server";

const PAIRS = ["BTC-USD", "ETH-USD", "SOL-USD", "BNB-USD"];
const INTERVALS = [60, 300, 900, 3600, 21600, 86400];

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const pair = params.get("pair") || "BTC-USD";
  const granularity = Number(params.get("granularity") || 300);

  if (!PAIRS.includes(pair) || !INTERVALS.includes(granularity)) {
    return NextResponse.json(
      { error: "Unsupported market or timeframe" },
      { status: 400 }
    );
  }

  try {
    const base = `https://api.exchange.coinbase.com/products/${pair}`;

    const [tickerRes, candlesRes] = await Promise.all([
      fetch(`${base}/ticker`, { cache: "no-store" }),
      fetch(`${base}/candles?granularity=${granularity}`, {
        cache: "no-store",
      }),
    ]);

    if (!tickerRes.ok || !candlesRes.ok) {
      throw new Error("Market data provider unavailable");
    }

    const ticker = await tickerRes.json();
    const raw = await candlesRes.json();

    const candles = raw
      .map((c: number[]) => ({
        time: c[0],
        low: c[1],
        high: c[2],
        open: c[3],
        close: c[4],
        volume: c[5],
      }))
      .sort(
        (a: { time: number }, b: { time: number }) =>
          a.time - b.time
      );

    return NextResponse.json({
      pair,
      price: Number(ticker.price),
      bid: Number(ticker.bid),
      ask: Number(ticker.ask),
      volume: Number(ticker.volume),
      candles,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to retrieve market data" },
      { status: 502 }
    );
  }
}