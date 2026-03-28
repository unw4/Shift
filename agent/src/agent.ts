// ══════════════════════════════════════════════════════════════════════════════
//  agent.ts — Shift AI Fee Management Agent
//
//  Run:  npm run dev          (development, hot-reload)
//        npm run build && npm start  (production)
// ══════════════════════════════════════════════════════════════════════════════

import 'dotenv/config';
import {
  createWalletClient,
  createPublicClient,
  http,
  parseAbi,
  formatUnits,
} from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { monadTestnet }        from './chains/monad.js';
import { CONFIG }              from './config.js';
import { fetchMarketData, analyzeVolatility } from './marketData.js';
import { sendWhatsApp, buildFeeUpdateMessage } from './whatsapp.js';
import { recordPrice, analyzeSignal, setPosition, clearPosition } from './trader.js';
import { Dex } from './dex.js';
import { TRADE_CONFIG, isTradingEnabled } from './config.js';

// ── ABI — only what the agent reads or writes ─────────────────────────────────
const HOOK_ABI = parseAbi([
  'function updateDynamicFee(uint256 newFee, string calldata volatilityLabel) external',
  'function currentFee() external view returns (uint256)',
  'function aiAgent() external view returns (address)',
  'function paused() external view returns (bool)',
  'function totalUpdates() external view returns (uint256)',
  'event FeeUpdated(uint256 indexed oldFee, uint256 indexed newFee, string volatilityLabel, uint256 timestamp)',
]);

// ── viem clients ──────────────────────────────────────────────────────────────

const account = privateKeyToAccount(CONFIG.privateKey);

const walletClient = createWalletClient({
  account,
  chain:     monadTestnet,
  transport: http(CONFIG.rpcUrl),
});

const publicClient = createPublicClient({
  chain:     monadTestnet,
  transport: http(CONFIG.rpcUrl),
});

// ── DEX (initialized lazily when trading is enabled) ─────────────────────────
const dex = isTradingEnabled()
  ? new Dex(publicClient, walletClient, account.address)
  : null;

// ── Helpers ───────────────────────────────────────────────────────────────────

const fmtFee = (fee: bigint) =>
  `${(parseFloat(formatUnits(fee, 18)) * 100).toFixed(4)}%`;

const decideFee = (label: 'LOW' | 'MEDIUM' | 'HIGH'): bigint =>
  CONFIG.fees[label];

// ── Trading cycle ─────────────────────────────────────────────────────────────

async function runTradingCycle(
  market:          { price: number; volume24h: number; priceChange1h: number },
  volatilityLabel: 'LOW' | 'MEDIUM' | 'HIGH',
): Promise<void> {
  console.log('\n[TRADE] ── Trading Cycle ──');

  // Record price for moving average / momentum
  recordPrice(market.price);

  const signal = analyzeSignal(
    market,
    volatilityLabel,
    TRADE_CONFIG.minTradePct,
    TRADE_CONFIG.maxTradePct,
  );

  console.log(`[TRADE] Signal     : ${signal.action} (conf=${signal.confidence.toFixed(2)}, size=${(signal.tradePct * 100).toFixed(1)}%)`);
  console.log(`[TRADE] Reason     : ${signal.reason}`);

  if (signal.action === 'HOLD') return;

  // ── BUY: spend `tradePct` of USDC balance on MON ──────────────────────────
  if (signal.action === 'BUY') {
    const usdcBalance = await dex!.getUsdcBalance();
    const decimals    = await dex!.getUsdcDecimals();

    console.log(`[TRADE] USDC bal   : ${formatUnits(usdcBalance, decimals)}`);
    if (usdcBalance === 0n) { console.log('[TRADE] No USDC — skipping BUY.'); return; }

    const tradeAmount = (usdcBalance * BigInt(Math.floor(signal.tradePct * 10_000))) / 10_000n;
    console.log(`[TRADE] Buying MON with ${formatUnits(tradeAmount, decimals)} USDC...`);

    const txHash = await dex!.buyMon(tradeAmount);
    const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash, confirmations: 1, timeout: 60_000 });

    if (receipt.status === 'success') {
      setPosition(market.price);
      console.log(`[TRADE] BUY confirmed in block ${receipt.blockNumber} ✓  entry=$${market.price.toFixed(5)}`);
      await sendWhatsApp(
        `🟢 *Shift Trader — BUY*\n\nSpent: ${formatUnits(tradeAmount, decimals)} USDC\nPrice: $${market.price.toFixed(5)}\nReason: ${signal.reason}\nTx: ${txHash.slice(0,10)}…`
      );
    } else {
      console.error(`[TRADE] BUY REVERTED: ${txHash}`);
    }
  }

  // ── SELL: sell `tradePct` of MON balance for USDC ─────────────────────────
  if (signal.action === 'SELL') {
    const monBalance = await dex!.getMonBalance();
    const usable     = monBalance > TRADE_CONFIG.gasReserveMon
      ? monBalance - TRADE_CONFIG.gasReserveMon
      : 0n;

    console.log(`[TRADE] MON bal    : ${formatUnits(monBalance, 18)} (usable: ${formatUnits(usable, 18)})`);
    if (usable === 0n) { console.log('[TRADE] No MON — skipping SELL.'); return; }

    const tradeAmount = (usable * BigInt(Math.floor(signal.tradePct * 10_000))) / 10_000n;
    console.log(`[TRADE] Selling ${formatUnits(tradeAmount, 18)} MON...`);

    const txHash  = await dex!.sellMon(tradeAmount);
    const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash, confirmations: 1, timeout: 60_000 });

    if (receipt.status === 'success') {
      clearPosition();
      console.log(`[TRADE] SELL confirmed in block ${receipt.blockNumber} ✓`);
      await sendWhatsApp(
        `🔴 *Shift Trader — SELL*\n\nSold: ${formatUnits(tradeAmount, 18)} MON\nPrice: $${market.price.toFixed(5)}\nReason: ${signal.reason}\nTx: ${txHash.slice(0,10)}…`
      );
    } else {
      console.error(`[TRADE] SELL REVERTED: ${txHash}`);
    }
  }
}

// ── One agent cycle ───────────────────────────────────────────────────────────

async function runAgentCycle(): Promise<void> {
  console.log(`\n[${new Date().toISOString()}] ───── Agent Cycle ─────`);

  let market:   Awaited<ReturnType<typeof fetchMarketData>> | undefined;
  let analysis: ReturnType<typeof analyzeVolatility>        | undefined;

  try {
    // 1. Read on-chain state in one multicall
    const [isPaused, onChainAgent, currentFee, totalUpdates] =
      await publicClient.multicall({
        contracts: [
          { address: CONFIG.hookAddress, abi: HOOK_ABI, functionName: 'paused'       },
          { address: CONFIG.hookAddress, abi: HOOK_ABI, functionName: 'aiAgent'      },
          { address: CONFIG.hookAddress, abi: HOOK_ABI, functionName: 'currentFee'   },
          { address: CONFIG.hookAddress, abi: HOOK_ABI, functionName: 'totalUpdates' },
        ],
        allowFailure: false,
      }) as [boolean, `0x${string}`, bigint, bigint];

    // 2. Verify authorization
    if (onChainAgent.toLowerCase() !== account.address.toLowerCase()) {
      console.error(`[ERROR] Wallet ${account.address} is NOT the authorized AI Agent.`);
      console.error(`[ERROR] On-chain agent: ${onChainAgent}. Check PRIVATE_KEY or setAIAgent().`);
      return;
    }

    // 3. Respect emergency pause
    if (isPaused) {
      console.warn('[WARN]  Hook is paused. Skipping update cycle.');
      return;
    }

    console.log(`[INFO]  On-chain fee  : ${fmtFee(currentFee)}`);
    console.log(`[INFO]  Total updates : ${totalUpdates}`);

    // 4. Fetch and analyze market data
    market   = await fetchMarketData();
    analysis = analyzeVolatility(market, CONFIG.volatility);

    console.log(`[INFO]  Price         : $${market.price.toFixed(2)}`);
    console.log(`[INFO]  Volume 24h    : $${(market.volume24h / 1e6).toFixed(2)}M`);
    console.log(`[INFO]  Volatility    : ${analysis.label} (score=${analysis.score.toFixed(3)})`);
    console.log(`[INFO]  Reasoning     : ${analysis.reasoning}`);

    // 5. Decide target fee
    const targetFee = decideFee(analysis.label);
    console.log(`[INFO]  Target fee    : ${fmtFee(targetFee)} [${analysis.label}]`);

    // 6. Skip if unchanged (save gas)
    if (targetFee === currentFee) {
      console.log('[INFO]  Fee unchanged — skipping transaction.');
      return;
    }

    // 7. Submit transaction
    console.log(`[TX]    Submitting updateDynamicFee(${fmtFee(targetFee)}, "${analysis.label}")...`);

    const txHash = await walletClient.writeContract({
      address:      CONFIG.hookAddress,
      abi:          HOOK_ABI,
      functionName: 'updateDynamicFee',
      args:         [targetFee, analysis.label],
    });

    console.log(`[TX]    Hash: ${txHash}`);

    // 8. Wait for confirmation
    const receipt = await publicClient.waitForTransactionReceipt({
      hash: txHash, confirmations: 1, timeout: 60_000,
    });

    if (receipt.status === 'success') {
      console.log(`[TX]    Confirmed in block ${receipt.blockNumber} ✓`);
      console.log(`[TX]    Fee shift: ${fmtFee(currentFee)} → ${fmtFee(targetFee)}`);

      // WhatsApp notification
      const msg = buildFeeUpdateMessage({
        oldFee:      fmtFee(currentFee),
        newFee:      fmtFee(targetFee),
        label:       analysis.label,
        txHash,
        blockNumber: receipt.blockNumber,
      });
      const wa = await sendWhatsApp(msg);
      if (wa.ok && wa.messageId) {
        console.log(`[WA]    Notification sent (${wa.messageId})`);
      } else if (!wa.ok) {
        console.warn(`[WA]    Notification failed: ${wa.error}`);
      }
    } else {
      console.error(`[TX]    Transaction REVERTED: ${txHash}`);
    }

  } catch (err) {
    console.error(`[ERROR] Cycle failed: ${err instanceof Error ? err.message : String(err)}`);
  }

  // ── TRADING CYCLE ──────────────────────────────────────────────────────────
  if (dex && isTradingEnabled() && market && analysis) {
    try {
      await runTradingCycle(market, analysis.label as 'LOW' | 'MEDIUM' | 'HIGH');
    } catch (err) {
      console.error(`[TRADE] Error: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  console.log('[INFO]  ───── Cycle complete ─────');
}

// ── Startup validation ────────────────────────────────────────────────────────

async function validateStartup(): Promise<void> {
  console.log('╔══════════════════════════════════════════════╗');
  console.log('║   Shift — AI Fee Management Agent v1.0   ║');
  console.log('╚══════════════════════════════════════════════╝');

  if (!CONFIG.privateKey.startsWith('0x') || CONFIG.privateKey.length !== 66) {
    throw new Error('AI_AGENT_PRIVATE_KEY is invalid. Must be a 32-byte hex string starting with 0x.');
  }

  console.log(`[CONFIG] Hook address   : ${CONFIG.hookAddress}`);
  console.log(`[CONFIG] Agent wallet   : ${account.address}`);
  console.log(`[CONFIG] Network        : Monad Testnet (${monadTestnet.id})`);
  console.log(`[CONFIG] Poll interval  : ${CONFIG.pollIntervalMs / 1_000}s`);
  console.log(`[CONFIG] Fee — LOW      : ${fmtFee(CONFIG.fees.LOW)}`);
  console.log(`[CONFIG] Fee — MEDIUM   : ${fmtFee(CONFIG.fees.MEDIUM)}`);
  console.log(`[CONFIG] Fee — HIGH     : ${fmtFee(CONFIG.fees.HIGH)}`);

  const blockNumber = await publicClient.getBlockNumber();
  console.log(`[CONFIG] Network OK     : latest block ${blockNumber}`);
}

// ── Entry point ───────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  await validateStartup();
  await runAgentCycle();
  console.log(`\n[INFO] Polling every ${CONFIG.pollIntervalMs / 1_000}s. Ctrl+C to stop.\n`);
  setInterval(runAgentCycle, CONFIG.pollIntervalMs);
}

main().catch((err) => {
  console.error('[FATAL]', err);
  process.exit(1);
});
