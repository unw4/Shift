// ══════════════════════════════════════════════════════════════════════════════
//  marketData.ts — Market analysis module for the Shift AI Agent
//
//  Data source: CoinGecko public API (free, no key required)
//
//  Optional env vars:
//    COINGECKO_COIN_ID   — coin to track (default: "ethereum")
//    COINGECKO_API_KEY   — Pro API key (switches to pro-api.coingecko.com)
// ══════════════════════════════════════════════════════════════════════════════

export interface MarketSnapshot {
  timestamp:     number; // Unix ms
  price:         number; // USD
  volume24h:     number; // USD
  priceChange1h: number; // Percent, e.g. 2.5 or -1.3
  rawVolatility: number; // Normalized 0–1
}

export interface VolatilityAnalysis {
  score:     number;               // Composite 0–1
  label:     'LOW' | 'MEDIUM' | 'HIGH';
  reasoning: string;
}

// ── CoinGecko config ──────────────────────────────────────────────────────────

const COIN_ID   = process.env.COINGECKO_COIN_ID ?? 'ethereum';
const CG_BASE   = process.env.COINGECKO_API_KEY
  ? 'https://pro-api.coingecko.com/api/v3'
  : 'https://api.coingecko.com/api/v3';

interface CoinGeckoMarketData {
  current_price:                         { usd: number };
  total_volume:                          { usd: number };
  price_change_percentage_1h_in_currency: { usd: number };
  price_change_percentage_24h:           number;
}

/**
 * Fetches a live market snapshot from CoinGecko.
 * Uses /coins/{id} endpoint — free tier, includes 1h change data.
 */
export async function fetchMarketData(): Promise<MarketSnapshot> {
  const params = new URLSearchParams({
    localization:    'false',
    tickers:         'false',
    market_data:     'true',
    community_data:  'false',
    developer_data:  'false',
  });

  const headers: Record<string, string> = { 'Accept': 'application/json' };
  if (process.env.COINGECKO_API_KEY) {
    headers['x-cg-pro-api-key'] = process.env.COINGECKO_API_KEY;
  }

  const res = await fetch(`${CG_BASE}/coins/${COIN_ID}?${params}`, { headers });

  if (!res.ok) {
    throw new Error(`CoinGecko API error: HTTP ${res.status}`);
  }

  const data = await res.json() as { market_data: CoinGeckoMarketData };
  const md   = data.market_data;

  if (!md) {
    throw new Error(`CoinGecko: no market_data for coin "${COIN_ID}"`);
  }

  const priceChange1h  = md.price_change_percentage_1h_in_currency?.usd ?? 0;
  const priceChange24h = md.price_change_percentage_24h ?? 0;

  // Derive rawVolatility from price change magnitudes:
  //   1h change: ±8% → score 1.0  (weight 70%)
  //   24h change: ±30% → score 1.0 (weight 30%)
  const rawVolatility = Math.max(0.01, Math.min(0.99,
    (Math.abs(priceChange1h)  / 8)  * 0.70 +
    (Math.abs(priceChange24h) / 30) * 0.30,
  ));

  return {
    timestamp:     Date.now(),
    price:         md.current_price.usd,
    volume24h:     md.total_volume.usd,
    priceChange1h,
    rawVolatility,
  };
}

/**
 * Computes a composite volatility score from multiple market signals.
 *
 * Weights:
 *   50% — raw price volatility
 *   30% — magnitude of 1-hour price change
 *   20% — 24h volume (high volume often precedes regime changes)
 */
export function analyzeVolatility(
  data:       MarketSnapshot,
  thresholds: { LOW_BELOW: number; HIGH_ABOVE: number }
): VolatilityAnalysis {
  const { rawVolatility, priceChange1h, volume24h } = data;

  const volSignal    = rawVolatility;
  const priceSignal  = Math.min(Math.abs(priceChange1h) / 10, 1);
  const volumeSignal = Math.min(volume24h / 5_000_000, 1);

  const score = (
    volSignal    * 0.50 +
    priceSignal  * 0.30 +
    volumeSignal * 0.20
  );

  let label:     VolatilityAnalysis['label'];
  let reasoning: string;

  if (score < thresholds.LOW_BELOW) {
    label     = 'LOW';
    reasoning = `Calm market — vol=${rawVolatility.toFixed(3)}, Δ1h=${priceChange1h.toFixed(2)}%, vol24h=$${(volume24h / 1e6).toFixed(2)}M`;
  } else if (score <= thresholds.HIGH_ABOVE) {
    label     = 'MEDIUM';
    reasoning = `Normal activity — vol=${rawVolatility.toFixed(3)}, Δ1h=${priceChange1h.toFixed(2)}%, vol24h=$${(volume24h / 1e6).toFixed(2)}M`;
  } else {
    label     = 'HIGH';
    reasoning = `Elevated volatility — vol=${rawVolatility.toFixed(3)}, Δ1h=${priceChange1h.toFixed(2)}%, vol24h=$${(volume24h / 1e6).toFixed(2)}M`;
  }

  return { score, label, reasoning };
}
