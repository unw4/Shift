// ══════════════════════════════════════════════════════════════════════════════
//  dex.ts — Uniswap V3 swaps for MON ↔ USDC on Monad Testnet
//
//  Router (SwapRouter02): 0xfe31f71c1b106eac32f1a19239c9a9a72ddfb900
//  QuoterV2:              0x661e93cca42afacb172121ef892830ca3b70f08d
//  WMON:                  0x3bd359C1119dA7Da1D913D1C4D2B7c461115433A
//  USDC:                  0xf817257fed379853cDe0fa4F97AB987181B1E5Ea
// ══════════════════════════════════════════════════════════════════════════════

import {
  parseAbi,
  formatUnits,
  encodeFunctionData,
  type PublicClient,
  type WalletClient,
} from 'viem';
import { TRADE_CONFIG } from './config.js';

// ── Constants ──────────────────────────────────────────────────────────────────

const POOL_FEE = 3000; // 0.3% — standard V3 fee tier for MON/USDC

// ── ABI ───────────────────────────────────────────────────────────────────────

const ROUTER_ABI = parseAbi([
  // Single-hop swap (payable — pass ETH value to swap native MON)
  'function exactInputSingle((address tokenIn, address tokenOut, uint24 fee, address recipient, uint256 amountIn, uint256 amountOutMinimum, uint160 sqrtPriceLimitX96) params) external payable returns (uint256 amountOut)',
  // Unwrap WMON back to native MON
  'function unwrapWETH9(uint256 amountMinimum, address recipient) external payable',
  // Batch calls in one tx
  'function multicall(bytes[] calldata data) external payable returns (bytes[] memory results)',
]);

const QUOTER_ABI = parseAbi([
  // Off-chain quote (eth_call only, not a view)
  'function quoteExactInputSingle((address tokenIn, address tokenOut, uint256 amountIn, uint24 fee, uint160 sqrtPriceLimitX96) params) external returns (uint256 amountOut, uint160 sqrtPriceX96After, uint32 initializedTicksCrossed, uint256 gasEstimate)',
]);

const ERC20_ABI = parseAbi([
  'function balanceOf(address owner) external view returns (uint256)',
  'function allowance(address owner, address spender) external view returns (uint256)',
  'function approve(address spender, uint256 amount) external returns (bool)',
  'function decimals() external view returns (uint8)',
]);

// ── Helpers ───────────────────────────────────────────────────────────────────

function applySlippage(amount: bigint, slippagePct: number): bigint {
  return (amount * BigInt(Math.floor((1 - slippagePct / 100) * 10_000))) / 10_000n;
}

// ── Main DEX class ────────────────────────────────────────────────────────────

export class Dex {
  constructor(
    private readonly pub:     PublicClient,
    private readonly wallet:  WalletClient,
    private readonly address: `0x${string}`,
  ) {}

  private get router()   { return TRADE_CONFIG.routerAddress!; }
  private get quoter()   { return TRADE_CONFIG.quoterAddress!; }
  private get usdc()     { return TRADE_CONFIG.usdcAddress!; }
  private get wmon()     { return TRADE_CONFIG.wmonAddress!; }
  private get slippage() { return TRADE_CONFIG.slippagePct; }

  // ── Balances ──────────────────────────────────────────────────────────────

  async getMonBalance(): Promise<bigint> {
    return this.pub.getBalance({ address: this.address });
  }

  async getUsdcBalance(): Promise<bigint> {
    return this.pub.readContract({
      address: this.usdc, abi: ERC20_ABI, functionName: 'balanceOf',
      args: [this.address],
    }) as Promise<bigint>;
  }

  async getUsdcDecimals(): Promise<number> {
    return Number(await this.pub.readContract({
      address: this.usdc, abi: ERC20_ABI, functionName: 'decimals',
    }));
  }

  // ── Quotes (via QuoterV2 — eth_call, no gas) ──────────────────────────────

  /** Quote: how much USDC for `monAmount` MON? */
  async quoteMonToUsdc(monAmount: bigint): Promise<bigint> {
    const result = await this.pub.readContract({
      address: this.quoter,
      abi:     QUOTER_ABI,
      functionName: 'quoteExactInputSingle',
      args: [{ tokenIn: this.wmon, tokenOut: this.usdc, amountIn: monAmount, fee: POOL_FEE, sqrtPriceLimitX96: 0n }],
    }) as [bigint, bigint, number, bigint];
    return result[0];
  }

  /** Quote: how much MON for `usdcAmount` USDC? */
  async quoteUsdcToMon(usdcAmount: bigint): Promise<bigint> {
    const result = await this.pub.readContract({
      address: this.quoter,
      abi:     QUOTER_ABI,
      functionName: 'quoteExactInputSingle',
      args: [{ tokenIn: this.usdc, tokenOut: this.wmon, amountIn: usdcAmount, fee: POOL_FEE, sqrtPriceLimitX96: 0n }],
    }) as [bigint, bigint, number, bigint];
    return result[0];
  }

  // ── Swaps ─────────────────────────────────────────────────────────────────

  /** Sell `monAmount` native MON → USDC. Returns tx hash. */
  async sellMon(monAmount: bigint): Promise<`0x${string}`> {
    const quote  = await this.quoteMonToUsdc(monAmount);
    const minOut = applySlippage(quote, this.slippage);

    console.log(`[DEX]   Selling ${formatUnits(monAmount, 18)} MON → ~${formatUnits(quote, 6)} USDC (min ${formatUnits(minOut, 6)})`);

    // exactInputSingle with msg.value = monAmount — router wraps MON → WMON internally
    return this.wallet.writeContract({
      address:      this.router,
      abi:          ROUTER_ABI,
      functionName: 'exactInputSingle',
      args: [{
        tokenIn:           this.wmon,
        tokenOut:          this.usdc,
        fee:               POOL_FEE,
        recipient:         this.address,
        amountIn:          monAmount,
        amountOutMinimum:  minOut,
        sqrtPriceLimitX96: 0n,
      }],
      value: monAmount,
    });
  }

  /** Buy native MON with `usdcAmount` USDC. Returns tx hash. */
  async buyMon(usdcAmount: bigint): Promise<`0x${string}`> {
    // Approve router if needed
    const allowance = await this.pub.readContract({
      address: this.usdc, abi: ERC20_ABI, functionName: 'allowance',
      args: [this.address, this.router],
    }) as bigint;

    if (allowance < usdcAmount) {
      console.log('[DEX]   Approving USDC...');
      const approveTx = await this.wallet.writeContract({
        address: this.usdc, abi: ERC20_ABI, functionName: 'approve',
        args:    [this.router, usdcAmount * 10n], // approve 10x to save future gas
      });
      await this.pub.waitForTransactionReceipt({ hash: approveTx, confirmations: 1 });
    }

    const quote  = await this.quoteUsdcToMon(usdcAmount);
    const minOut = applySlippage(quote, this.slippage);

    const decimals = await this.getUsdcDecimals();
    console.log(`[DEX]   Buying MON with ${formatUnits(usdcAmount, decimals)} USDC → ~${formatUnits(quote, 18)} MON (min ${formatUnits(minOut, 18)})`);

    // Multicall: swap USDC→WMON (recipient=router) then unwrapWETH9 to get native MON
    const swapData = encodeFunctionData({
      abi:          ROUTER_ABI,
      functionName: 'exactInputSingle',
      args: [{
        tokenIn:           this.usdc,
        tokenOut:          this.wmon,
        fee:               POOL_FEE,
        recipient:         this.router, // router holds WMON temporarily
        amountIn:          usdcAmount,
        amountOutMinimum:  minOut,
        sqrtPriceLimitX96: 0n,
      }],
    });

    const unwrapData = encodeFunctionData({
      abi:          ROUTER_ABI,
      functionName: 'unwrapWETH9',
      args:         [minOut, this.address],
    });

    return this.wallet.writeContract({
      address:      this.router,
      abi:          ROUTER_ABI,
      functionName: 'multicall',
      args:         [[swapData, unwrapData]],
    });
  }
}
