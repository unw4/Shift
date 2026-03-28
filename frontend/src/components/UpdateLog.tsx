'use client';

import { useWatchContractEvent, usePublicClient } from 'wagmi';
import { parseAbiItem }                           from 'viem';
import { SHIFT_AMM_HOOK_ABI }                     from '@/lib/abi';
import { useState, useEffect, useCallback }       from 'react';

export interface FeeUpdateEntry {
  id:              string;
  oldFee:          bigint;
  newFee:          bigint;
  volatilityLabel: string;
  timestamp:       number;
  txHash:          `0x${string}`;
  blockNumber:     bigint;
}

interface Props {
  hookAddress?:   `0x${string}`;
  onLatestUpdate: (entry: FeeUpdateEntry) => void;
}

const fmtFee  = (fee: bigint) => (Number(fee) / 1e18 * 100).toFixed(4) + '%';
const shortTx = (h: string)   => `${h.slice(0, 8)}…${h.slice(-6)}`;
const fmtTime = (unix: number) =>
  new Date(unix * 1000).toLocaleTimeString('en-US', { hour12: false });

const LABEL_STYLE: Record<string, string> = {
  LOW:    'text-status-up    border-status-up/40',
  MEDIUM: 'text-status-warn  border-status-warn/40',
  HIGH:   'text-status-down  border-status-down/40',
};

export function UpdateLog({ hookAddress, onLatestUpdate }: Props) {
  const [entries, setEntries] = useState<FeeUpdateEntry[]>([]);
  const publicClient          = usePublicClient();
  const enabled               = !!hookAddress;

  const addEntries = useCallback((newOnes: FeeUpdateEntry[]) => {
    setEntries((prev) => {
      const seen  = new Set(prev.map((e) => e.id));
      const fresh = newOnes.filter((e) => !seen.has(e.id));
      if (!fresh.length) return prev;
      return [...fresh, ...prev].slice(0, 50);
    });
    if (newOnes.length > 0) onLatestUpdate(newOnes[0]);
  }, [onLatestUpdate]);

  // Fetch historical events on mount
  useEffect(() => {
    if (!enabled || !publicClient) return;
    (async () => {
      try {
        const latest   = await publicClient.getBlockNumber();
        const fromBlock = latest > 20000n ? latest - 20000n : 0n;
        const logs = await publicClient.getLogs({
          address:   hookAddress,
          event:     parseAbiItem(
            'event FeeUpdated(uint256 indexed oldFee, uint256 indexed newFee, string volatilityLabel, uint256 timestamp)'
          ),
          fromBlock,
          toBlock: 'latest',
        });
        const historical: FeeUpdateEntry[] = [...logs].reverse().map((log) => ({
          id:              `${log.transactionHash}-${log.logIndex}`,
          oldFee:          log.args.oldFee!,
          newFee:          log.args.newFee!,
          volatilityLabel: log.args.volatilityLabel!,
          timestamp:       Number(log.args.timestamp!),
          txHash:          log.transactionHash!,
          blockNumber:     log.blockNumber!,
        }));
        addEntries(historical);
      } catch (e) {
        console.warn('[UpdateLog] Historical fetch failed:', e);
      }
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, hookAddress]);

  // Watch for new live events
  useWatchContractEvent({
    address:   hookAddress!,
    abi:       SHIFT_AMM_HOOK_ABI,
    eventName: 'FeeUpdated',
    enabled,
    onLogs(logs) {
      const fresh: FeeUpdateEntry[] = logs.map((log) => ({
        id:              `${log.transactionHash}-${log.logIndex}`,
        oldFee:          log.args.oldFee!,
        newFee:          log.args.newFee!,
        volatilityLabel: log.args.volatilityLabel!,
        timestamp:       Number(log.args.timestamp!),
        txHash:          log.transactionHash!,
        blockNumber:     log.blockNumber!,
      }));
      addEntries(fresh);
    },
  });

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <span className="label mb-0">Agent Activity Log</span>
        <span className="text-[11px] text-text-muted tracking-wide font-mono">{entries.length} entries</span>
      </div>

      {!enabled && (
        <p className="text-text-muted text-[11px] tracking-wide py-4">
          Contract address not configured
        </p>
      )}

      {enabled && entries.length === 0 && (
        <div className="py-8 text-center border border-border-subtle bg-surface">
          <p className="text-text-muted text-[11px] tracking-wide">No fee updates yet</p>
          <p className="text-text-muted text-[11px] mt-1 opacity-60">Agent will post here on first cycle</p>
        </div>
      )}

      {entries.length > 0 && (
        <div className="overflow-x-auto">
          {/* Header */}
          <div className="grid grid-cols-[90px_90px_90px_80px_auto] gap-x-4 py-2 border-b border-border-mid">
            {['Time', 'Old Fee', 'New Fee', 'Regime', 'Tx Hash'].map((h) => (
              <span key={h} className="text-[10px] text-text-muted font-semibold tracking-[0.06em] uppercase">{h}</span>
            ))}
          </div>

          {/* Rows */}
          <div className="divide-y divide-border-subtle">
            {entries.map((e, i) => {
              const lc = LABEL_STYLE[e.volatilityLabel] ?? 'text-text-secondary border-border-mid';
              return (
                <div
                  key={e.id}
                  className={`grid grid-cols-[90px_90px_90px_80px_auto] gap-x-4 py-2.5
                              text-[12px] font-mono tabular-nums items-center
                              transition-colors hover:bg-surface-hover
                              ${i === 0 ? 'bg-surface-hover/50' : ''}`}
                >
                  <span className="text-text-secondary">{fmtTime(e.timestamp)}</span>
                  <span className="text-text-muted">{fmtFee(e.oldFee)}</span>
                  <span className="text-text-primary font-semibold">{fmtFee(e.newFee)}</span>
                  <span className={`badge ${lc} py-0`}>{e.volatilityLabel}</span>
                  <a
                    href={`https://testnet.monadexplorer.com/tx/${e.txHash}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-text-muted hover:text-text-primary transition-colors"
                  >
                    {shortTx(e.txHash)} ↗
                  </a>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
