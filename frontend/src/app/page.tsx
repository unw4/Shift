'use client';

import { useReadContracts }      from 'wagmi';
import { useState, useCallback } from 'react';
import { Header }                from '@/components/Header';
import { FeeDisplay }            from '@/components/FeeDisplay';
import { VolatilityStatus }      from '@/components/VolatilityStatus';
import { ClaudeMascot }          from '@/components/ClaudeMascot';
import { AgentStatus }           from '@/components/AgentStatus';
import { UpdateLog }             from '@/components/UpdateLog';
import type { FeeUpdateEntry }   from '@/components/UpdateLog';
import { TradeStats }            from '@/components/TradeStats';
import { Footer }                from '@/components/Footer';
import { SHIFT_AMM_HOOK_ABI }    from '@/lib/abi';

const HOOK_ADDRESS = process.env.NEXT_PUBLIC_HOOK_ADDRESS as `0x${string}` | undefined;

export default function DashboardPage() {
  const [latestUpdate, setLatestUpdate] = useState<FeeUpdateEntry | null>(null);

  const handleLatestUpdate = useCallback((entry: FeeUpdateEntry) => {
    setLatestUpdate(entry);
  }, []);

  const { data } = useReadContracts({
    contracts: [
      { address: HOOK_ADDRESS!, abi: SHIFT_AMM_HOOK_ABI, functionName: 'aiAgent'     },
      { address: HOOK_ADDRESS!, abi: SHIFT_AMM_HOOK_ABI, functionName: 'currentFee'  },
    ],
    query: { enabled: !!HOOK_ADDRESS, staleTime: 5_000, refetchInterval: 5_000 },
  });
  const aiAgent    = data?.[0]?.result as `0x${string}` | undefined;
  const currentFee = data?.[1]?.result as bigint | undefined;

  // Derive regime from on-chain fee when no events are available yet
  const derivedRegime: 'LOW' | 'MEDIUM' | 'HIGH' | null =
    currentFee === undefined ? null :
    currentFee <= 500000000000000n   ? 'LOW'    : // ≤ 0.05%
    currentFee <= 10000000000000000n ? 'MEDIUM' : // ≤ 1.00%
    'HIGH';

  const mascotRegime =
    (latestUpdate?.volatilityLabel as 'LOW' | 'MEDIUM' | 'HIGH' | null) ?? derivedRegime;

  return (
    <div className="min-h-screen flex flex-col bg-surface text-text-primary font-sans">

      <Header />

      <main className="flex-1 max-w-7xl mx-auto w-full px-5 py-6 flex flex-col gap-4">

        {/* Title bar */}
        <div className="bg-surface-raised border border-border-subtle p-4 flex items-center justify-between">
          <div>
            <h2 className="text-[13px] font-semibold tracking-[0.06em] text-text-secondary">
              Balancer V3 Hook — Monad Testnet
            </h2>
            <p className="text-[11px] text-text-muted mt-0.5 tracking-wide">
              AI agent adjusts swap fee every 5 min based on volatility regime
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] text-text-muted tracking-wide">Fee Bounds</p>
            <p className="text-sm font-semibold text-text-primary tracking-wide font-mono">
              0.01% <span className="text-text-muted">—</span> 5.00%
            </p>
          </div>
        </div>

        {/* Metric cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <FeeDisplay hookAddress={HOOK_ADDRESS} />
          <VolatilityStatus
            label={mascotRegime}
            timestamp={latestUpdate?.timestamp ?? null}
          />
          <AgentStatus hookAddress={HOOK_ADDRESS} />
          <ClaudeMascot regime={mascotRegime} />
        </div>

        {/* Trade stat boxes */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <TradeStats agentAddress={aiAgent} />
        </div>

        {/* Activity log */}
        <UpdateLog
          hookAddress={HOOK_ADDRESS}
          onLatestUpdate={handleLatestUpdate}
        />

      </main>

      <Footer hookAddress={HOOK_ADDRESS} aiAgent={aiAgent} />
    </div>
  );
}
