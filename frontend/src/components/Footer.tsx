'use client';

import { useAccount, useBlockNumber } from 'wagmi';
import { monadTestnet }               from '@/lib/wagmiConfig';

interface Props {
  hookAddress?: `0x${string}`;
  aiAgent?:     `0x${string}`;
}

const shortAddr = (a?: string) => a ? `${a.slice(0, 6)}...${a.slice(-4)}` : '—';

export function Footer({ hookAddress, aiAgent }: Props) {
  const { isConnected } = useAccount();
  const { data: block } = useBlockNumber({
    watch: true,
    query: { refetchInterval: 4_000 },
  });

  return (
    <footer className="border-t border-border-subtle mt-auto bg-surface">
      <div className="max-w-7xl mx-auto px-5 py-3">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-[11px] text-text-muted tracking-[0.04em]">

          <span>
            Network{' '}
            <span className={isConnected ? 'text-status-up' : 'text-text-muted'}>
              {monadTestnet.name}
            </span>
          </span>

          <span>
            Block{' '}
            <span className="text-text-secondary font-mono tabular-nums">{block?.toString() ?? '—'}</span>
          </span>

          <span>
            Hook{' '}
            {hookAddress ? (
              <a
                href={`https://testnet.monadexplorer.com/address/${hookAddress}`}
                target="_blank"
                rel="noreferrer"
                className="text-text-secondary hover:text-text-primary transition-colors"
              >
                {shortAddr(hookAddress)} ↗
              </a>
            ) : (
              <span className="text-text-muted">Not set</span>
            )}
          </span>

          <span>Agent <span className="text-text-secondary">{shortAddr(aiAgent)}</span></span>

          <span className="ml-auto text-text-muted">Fee bounds: 0.01% — 5.00%</span>
        </div>
      </div>
    </footer>
  );
}
