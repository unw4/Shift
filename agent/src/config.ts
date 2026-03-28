import 'dotenv/config';

function requireEnv(key: string): string {
  const val = process.env[key];
  if (!val) throw new Error(`[Config] Missing required env var: ${key}`);
  return val;
}

// ── Fee levels in WAD format (1e18 == 100%) ───────────────────────────────────
//    These must sit within the contract's hard MIN_FEE / MAX_FEE bounds.
//    MIN_FEE = 1e14 (0.01%)   MAX_FEE = 5e16 (5.00%)
export const FEE_LEVELS = {
  LOW:    BigInt('500000000000000'),   // 0.05% — low-volatility discount
  MEDIUM: BigInt('10000000000000000'), // 1.00% — normal markets
  HIGH:   BigInt('30000000000000000'), // 3.00% — high-volatility premium
} as const;

// ── Volatility score thresholds (composite 0–1 score) ────────────────────────
export const VOLATILITY_THRESHOLDS = {
  LOW_BELOW:  0.15,  // score < 0.15  → LOW
  HIGH_ABOVE: 0.35,  // score > 0.35  → HIGH
  // else                             → MEDIUM
} as const;

// ── Trading config (optional — agent still runs without these) ────────────────
export const TRADE_CONFIG = {
  routerAddress: process.env.DEX_ROUTER_ADDRESS as `0x${string}` | undefined,
  quoterAddress: process.env.DEX_QUOTER_ADDRESS as `0x${string}` | undefined,
  usdcAddress:   process.env.USDC_ADDRESS       as `0x${string}` | undefined,
  wmonAddress:   process.env.WMON_ADDRESS        as `0x${string}` | undefined,
  minTradePct:   parseFloat(process.env.TRADE_MIN_PCT   ?? '0.01'), // 1%
  maxTradePct:   parseFloat(process.env.TRADE_MAX_PCT   ?? '0.05'), // 5%
  slippagePct:   parseFloat(process.env.TRADE_SLIPPAGE  ?? '0.5'),  // 0.5%
  gasReserveMon: BigInt(process.env.GAS_RESERVE_MON     ?? '200000000000000000'), // 0.2 MON
} as const;

export function isTradingEnabled(): boolean {
  return !!(
    TRADE_CONFIG.routerAddress &&
    TRADE_CONFIG.quoterAddress &&
    TRADE_CONFIG.usdcAddress   &&
    TRADE_CONFIG.wmonAddress
  );
}

export const CONFIG = {
  rpcUrl:         process.env.MONAD_RPC_URL     ?? 'https://testnet-rpc.monad.xyz',
  hookAddress:    requireEnv('HOOK_ADDRESS')    as `0x${string}`,
  privateKey:     requireEnv('AI_AGENT_PRIVATE_KEY') as `0x${string}`,
  pollIntervalMs: parseInt(process.env.POLL_INTERVAL_MS ?? '300000', 10),
  fees:           FEE_LEVELS,
  volatility:     VOLATILITY_THRESHOLDS,
} as const;
