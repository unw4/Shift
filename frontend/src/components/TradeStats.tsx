'use client';

import { usePublicClient } from 'wagmi';
import { parseAbiItem, formatUnits } from 'viem';
import { useState, useEffect, useCallback } from 'react';

const USDC_ADDRESS = process.env.NEXT_PUBLIC_USDC_ADDRESS as `0x${string}` | undefined;

const TRANSFER_EVENT = parseAbiItem(
  'event Transfer(address indexed from, address indexed to, uint256 value)'
);

interface StatBox {
  label: string;
  value: string;
  sub?:  string;
  color?: string;
}

interface Props {
  agentAddress?: `0x${string}`;
}

export function TradeStats({ agentAddress }: Props) {
  const [total,     setTotal]     = useState<number>(0);
  const [buyCount,  setBuyCount]  = useState<number>(0);
  const [sellCount, setSellCount] = useState<number>(0);
  const [lastTrade, setLastTrade] = useState<{ action: 'BUY' | 'SELL'; amount: bigint } | null>(null);
  const [loading,   setLoading]   = useState(false);
  const publicClient = usePublicClient();
  const enabled = !!agentAddress && !!USDC_ADDRESS;

  const fetchTrades = useCallback(async () => {
    if (!enabled || !publicClient) return;
    setLoading(true);
    try {
      const latest    = await publicClient.getBlockNumber();
      const fromBlock = latest > 50000n ? latest - 50000n : 0n;

      const [buyLogs, sellLogs] = await Promise.all([
        publicClient.getLogs({ address: USDC_ADDRESS, event: TRANSFER_EVENT, args: { from: agentAddress }, fromBlock, toBlock: 'latest' }),
        publicClient.getLogs({ address: USDC_ADDRESS, event: TRANSFER_EVENT, args: { to:   agentAddress }, fromBlock, toBlock: 'latest' }),
      ]);

      setBuyCount(buyLogs.length);
      setSellCount(sellLogs.length);
      setTotal(buyLogs.length + sellLogs.length);

      const allLogs = [
        ...buyLogs.map(l  => ({ action: 'BUY'  as const, blockNumber: l.blockNumber, amount: (l.args as any).value as bigint })),
        ...sellLogs.map(l => ({ action: 'SELL' as const, blockNumber: l.blockNumber, amount: (l.args as any).value as bigint })),
      ].sort((a, b) => Number(b.blockNumber - a.blockNumber));

      if (allLogs.length > 0) {
        setLastTrade({ action: allLogs[0].action, amount: allLogs[0].amount });
      }
    } catch (e) {
      console.warn('[TradeStats] fetch failed:', e);
    } finally {
      setLoading(false);
    }
  }, [enabled, agentAddress, publicClient]);

  useEffect(() => { fetchTrades(); }, [fetchTrades]);

  const fmtUsdc = (v: bigint) => `$${parseFloat(formatUnits(v, 6)).toFixed(2)}`;

  const boxes: StatBox[] = [
    {
      label: 'Total Trades',
      value: loading ? '—' : String(total),
      sub:   'since last 50k blocks',
      color: 'text-text-primary',
    },
    {
      label: 'BUY',
      value: loading ? '—' : String(buyCount),
      sub:   'USDC → MON',
      color: 'text-status-up',
    },
    {
      label: 'SELL',
      value: loading ? '—' : String(sellCount),
      sub:   'MON → USDC',
      color: 'text-status-down',
    },
    {
      label: 'Last Trade',
      value: loading ? '—' : lastTrade ? fmtUsdc(lastTrade.amount) : '—',
      sub:   lastTrade ? lastTrade.action : 'no trades yet',
      color: lastTrade?.action === 'BUY' ? 'text-status-up' : lastTrade?.action === 'SELL' ? 'text-status-down' : 'text-text-muted',
    },
  ];

  return (
    <>
      {boxes.map((box) => (
        <div key={box.label} className="card flex flex-col justify-between gap-3">
          <span className="label mb-0">{box.label}</span>
          <span className={`text-4xl font-bold tabular-nums font-mono ${box.color}`}>
            {box.value}
          </span>
          {box.sub && (
            <span className="text-[11px] text-text-muted tracking-wide">{box.sub}</span>
          )}
        </div>
      ))}
    </>
  );
}
