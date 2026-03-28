'use client';

import { usePublicClient } from 'wagmi';
import { parseAbiItem, formatUnits } from 'viem';
import { useState, useEffect, useCallback } from 'react';

export interface TradeEntry {
  id:          string;
  action:      'BUY' | 'SELL';
  amount:      bigint;       // USDC amount (6 decimals)
  txHash:      `0x${string}`;
  blockNumber: bigint;
  timestamp:   number;
}

interface Props {
  agentAddress?: `0x${string}`;
}

const USDC_ADDRESS = process.env.NEXT_PUBLIC_USDC_ADDRESS as `0x${string}` | undefined;

const shortTx  = (h: string)   => `${h.slice(0, 8)}…${h.slice(-6)}`;
const fmtTime  = (unix: number) =>
  new Date(unix * 1000).toLocaleTimeString('en-US', { hour12: false });
const fmtUsdc  = (amount: bigint) => `$${parseFloat(formatUnits(amount, 6)).toFixed(2)}`;

const TRANSFER_EVENT = parseAbiItem(
  'event Transfer(address indexed from, address indexed to, uint256 value)'
);

export function TradeLog({ agentAddress }: Props) {
  const [entries, setEntries]   = useState<TradeEntry[]>([]);
  const [loading, setLoading]   = useState(false);
  const publicClient            = usePublicClient();
  const enabled                 = !!agentAddress && !!USDC_ADDRESS;

  const buildEntry = useCallback(async (
    log: { transactionHash: `0x${string}`; blockNumber: bigint; args: { from?: `0x${string}`; to?: `0x${string}`; value?: bigint }; logIndex: number },
    action: 'BUY' | 'SELL',
  ): Promise<TradeEntry> => {
    let timestamp = 0;
    try {
      const block = await publicClient!.getBlock({ blockNumber: log.blockNumber });
      timestamp = Number(block.timestamp);
    } catch { /* fallback 0 */ }
    return {
      id:          `${log.transactionHash}-${log.logIndex}`,
      action,
      amount:      log.args.value ?? 0n,
      txHash:      log.transactionHash,
      blockNumber: log.blockNumber,
      timestamp,
    };
  }, [publicClient]);

  useEffect(() => {
    if (!enabled || !publicClient) return;
    setLoading(true);

    (async () => {
      try {
        const latest    = await publicClient.getBlockNumber();
        const fromBlock = latest > 50000n ? latest - 50000n : 0n;

        // BUY: agent sends USDC out (from=agent)
        const buyLogs = await publicClient.getLogs({
          address:   USDC_ADDRESS,
          event:     TRANSFER_EVENT,
          args:      { from: agentAddress },
          fromBlock,
          toBlock:   'latest',
        });

        // SELL: agent receives USDC (to=agent)
        const sellLogs = await publicClient.getLogs({
          address:   USDC_ADDRESS,
          event:     TRANSFER_EVENT,
          args:      { to: agentAddress },
          fromBlock,
          toBlock:   'latest',
        });

        const buys  = await Promise.all(buyLogs.map((l)  => buildEntry(l as any, 'BUY')));
        const sells = await Promise.all(sellLogs.map((l) => buildEntry(l as any, 'SELL')));

        const all = [...buys, ...sells]
          .sort((a, b) => Number(b.blockNumber - a.blockNumber))
          .slice(0, 50);

        setEntries(all);
      } catch (e) {
        console.warn('[TradeLog] fetch failed:', e);
      } finally {
        setLoading(false);
      }
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, agentAddress]);

  const buyCount  = entries.filter((e) => e.action === 'BUY').length;
  const sellCount = entries.filter((e) => e.action === 'SELL').length;

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <span className="label mb-0">Trade Log</span>
        <div className="flex items-center gap-3">
          <span className="text-[11px] text-status-up    font-mono">{buyCount}  BUY</span>
          <span className="text-[11px] text-text-muted   font-mono">/</span>
          <span className="text-[11px] text-status-down  font-mono">{sellCount} SELL</span>
          <span className="text-[11px] text-text-muted tracking-wide font-mono">{entries.length} total</span>
        </div>
      </div>

      {!enabled && (
        <p className="text-text-muted text-[11px] tracking-wide py-4">
          Agent address not available
        </p>
      )}

      {enabled && loading && (
        <div className="py-8 text-center">
          <p className="text-text-muted text-[11px] tracking-wide animate-pulse">Loading trade history…</p>
        </div>
      )}

      {enabled && !loading && entries.length === 0 && (
        <div className="py-8 text-center border border-border-subtle bg-surface">
          <p className="text-text-muted text-[11px] tracking-wide">No trades yet</p>
          <p className="text-text-muted text-[11px] mt-1 opacity-60">Agent will post here after first BUY or SELL</p>
        </div>
      )}

      {entries.length > 0 && (
        <div className="overflow-x-auto">
          <div className="grid grid-cols-[80px_60px_100px_auto] gap-x-4 py-2 border-b border-border-mid">
            {['Time', 'Type', 'USDC', 'Tx Hash'].map((h) => (
              <span key={h} className="text-[10px] text-text-muted font-semibold tracking-[0.06em] uppercase">{h}</span>
            ))}
          </div>

          <div className="divide-y divide-border-subtle">
            {entries.map((e, i) => (
              <div
                key={e.id}
                className={`grid grid-cols-[80px_60px_100px_auto] gap-x-4 py-2.5
                            text-[12px] font-mono tabular-nums items-center
                            transition-colors hover:bg-surface-hover
                            ${i === 0 ? 'bg-surface-hover/50' : ''}`}
              >
                <span className="text-text-secondary">{fmtTime(e.timestamp)}</span>
                <span className={`badge py-0 ${
                  e.action === 'BUY'
                    ? 'text-status-up border-status-up/40'
                    : 'text-status-down border-status-down/40'
                }`}>
                  {e.action === 'BUY' ? '▲ BUY' : '▼ SELL'}
                </span>
                <span className="text-text-primary font-semibold">{fmtUsdc(e.amount)}</span>
                <a
                  href={`https://testnet.monadexplorer.com/tx/${e.txHash}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-text-muted hover:text-text-primary transition-colors"
                >
                  {shortTx(e.txHash)} ↗
                </a>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
