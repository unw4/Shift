// ══════════════════════════════════════════════════════════════════════════════
//  trader.ts — Price history, signal generation, stop-loss tracking
// ══════════════════════════════════════════════════════════════════════════════

import type { MarketSnapshot } from './marketData.js';

// ── Price history (ring buffer — last 12 cycles = 1 hour) ─────────────────────
const HISTORY_LEN = 12;
const priceHistory: number[] = [];

export interface TradeSignal {
  action:     'BUY' | 'SELL' | 'HOLD';
  confidence: number; // 0–1
  tradePct:   number; // fraction of balance to use (e.g. 0.03 = 3%)
  reason:     string;
}

// ── Open position tracking ─────────────────────────────────────────────────────
let entryPrice: number | null = null;   // price we last bought MON at
let hasPosition = false;

export function setPosition(price: number): void {
  entryPrice  = price;
  hasPosition = true;
}

export function clearPosition(): void {
  entryPrice  = null;
  hasPosition = false;
}

export function getPosition(): { hasPosition: boolean; entryPrice: number | null } {
  return { hasPosition, entryPrice };
}

// ── Helpers ───────────────────────────────────────────────────────────────────

export function recordPrice(price: number): void {
  priceHistory.push(price);
  if (priceHistory.length > HISTORY_LEN) priceHistory.shift();
}

function movingAverage(): number {
  return priceHistory.reduce((a, b) => a + b, 0) / priceHistory.length;
}

/** Short-term momentum: (now − 3 cycles ago) / 3 cycles ago */
function momentum(): number {
  if (priceHistory.length < 4) return 0;
  const now  = priceHistory.at(-1)!;
  const prev = priceHistory.at(-4)!;
  return (now - prev) / prev;
}

function lerp(min: number, max: number, t: number): number {
  return min + (max - min) * Math.min(1, Math.max(0, t));
}

// ── Signal generation ─────────────────────────────────────────────────────────

export function analyzeSignal(
  market:         MarketSnapshot,
  volatilityLabel: 'LOW' | 'MEDIUM' | 'HIGH',
  minTradePct:    number,
  maxTradePct:    number,
): TradeSignal {

  // Need at least 6 data points before trading
  if (priceHistory.length < 6) {
    return { action: 'HOLD', confidence: 0, tradePct: 0,
      reason: `Warming up — ${priceHistory.length}/${HISTORY_LEN} price samples collected` };
  }

  const price = market.price;
  const ma    = movingAverage();
  const mom   = momentum();
  const dev   = (price - ma) / ma; // deviation from moving average

  // ── STOP LOSS ─────────────────────────────────────────────────────────────
  if (hasPosition && entryPrice !== null) {
    const pnl = (price - entryPrice) / entryPrice;
    if (pnl <= -0.03) {
      return {
        action:     'SELL',
        confidence: 1,
        tradePct:   maxTradePct,
        reason:     `STOP LOSS — position down ${(pnl * 100).toFixed(2)}% from entry $${entryPrice.toFixed(5)}`,
      };
    }
    if (pnl >= 0.025) {
      const conf = Math.min(pnl / 0.05, 1);
      return {
        action:     'SELL',
        confidence: conf,
        tradePct:   lerp(minTradePct, maxTradePct, conf),
        reason:     `TAKE PROFIT — position up ${(pnl * 100).toFixed(2)}% from entry $${entryPrice.toFixed(5)}`,
      };
    }
  }

  // ── SELL signals ──────────────────────────────────────────────────────────
  if (volatilityLabel === 'HIGH') {
    const conf = Math.min(0.3 + Math.abs(market.priceChange1h) / 5, 1);
    return {
      action:     'SELL',
      confidence: conf,
      tradePct:   lerp(minTradePct, maxTradePct, conf),
      reason:     `HIGH volatility — reducing exposure (1h: ${market.priceChange1h.toFixed(2)}%)`,
    };
  }

  if (dev > 0.015 && mom < -0.003) {
    const conf = Math.min(dev / 0.04, 1);
    return {
      action:     'SELL',
      confidence: conf,
      tradePct:   lerp(minTradePct, maxTradePct, conf),
      reason:     `${(dev * 100).toFixed(2)}% above MA, momentum turning negative (${(mom * 100).toFixed(2)}%)`,
    };
  }

  // ── BUY signals ───────────────────────────────────────────────────────────
  if (dev < -0.01 && mom > 0.001 && volatilityLabel !== 'HIGH') {
    const conf = Math.min(Math.abs(dev) / 0.04, 1);
    return {
      action:     'BUY',
      confidence: conf,
      tradePct:   lerp(minTradePct, maxTradePct, conf),
      reason:     `Dip buy — ${(Math.abs(dev) * 100).toFixed(2)}% below MA, momentum: ${(mom * 100).toFixed(2)}%`,
    };
  }

  if (mom > 0.01 && volatilityLabel === 'LOW' && dev < 0.01) {
    const conf = Math.min(mom / 0.03, 1);
    return {
      action:     'BUY',
      confidence: conf,
      tradePct:   lerp(minTradePct, maxTradePct, conf),
      reason:     `Calm uptrend — momentum ${(mom * 100).toFixed(2)}%, low volatility`,
    };
  }

  // ── HOLD ──────────────────────────────────────────────────────────────────
  return {
    action:     'HOLD',
    confidence: 0,
    tradePct:   0,
    reason:     `No clear signal (MA dev: ${(dev * 100).toFixed(2)}%, mom: ${(mom * 100).toFixed(2)}%)`,
  };
}
