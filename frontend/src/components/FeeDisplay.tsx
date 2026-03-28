'use client';

import { useReadContracts }   from 'wagmi';
import { SHIFT_AMM_HOOK_ABI } from '@/lib/abi';

interface Props {
  hookAddress?: `0x${string}`;
}

const fmtFee = (fee: bigint | undefined) =>
  fee !== undefined ? (Number(fee) / 1e18 * 100).toFixed(4) : '—';

export function FeeDisplay({ hookAddress }: Props) {
  const enabled = !!hookAddress;

  const { data, isLoading, isError } = useReadContracts({
    contracts: [
      { address: hookAddress!, abi: SHIFT_AMM_HOOK_ABI, functionName: 'currentFee'   },
      { address: hookAddress!, abi: SHIFT_AMM_HOOK_ABI, functionName: 'MIN_FEE'      },
      { address: hookAddress!, abi: SHIFT_AMM_HOOK_ABI, functionName: 'MAX_FEE'      },
      { address: hookAddress!, abi: SHIFT_AMM_HOOK_ABI, functionName: 'paused'       },
      { address: hookAddress!, abi: SHIFT_AMM_HOOK_ABI, functionName: 'totalUpdates' },
    ],
    query: { enabled, refetchInterval: 5_000 },
  });

  const currentFee   = data?.[0]?.result as bigint | undefined;
  const minFee       = data?.[1]?.result as bigint | undefined;
  const maxFee       = data?.[2]?.result as bigint | undefined;
  const isPaused     = data?.[3]?.result as boolean | undefined;
  const totalUpdates = data?.[4]?.result as bigint | undefined;

  const rangePercent =
    currentFee !== undefined && minFee !== undefined && maxFee !== undefined
      ? Number((currentFee - minFee) * 100n / (maxFee - minFee))
      : 0;

  return (
    <div className="card h-full flex flex-col gap-5">

      {/* Header */}
      <div className="flex items-center justify-between">
        <span className="label mb-0">Current Swap Fee</span>
        <div className="flex items-center gap-2">
          {isPaused && <span className="badge border-status-down/40 text-status-down">Paused</span>}
          {!isPaused && enabled && (
            <span className="badge border-status-up/40 text-status-up">
              <span className="inline-block w-1.5 h-1.5 bg-status-up mr-1 animate-blink" />
              Live
            </span>
          )}
        </div>
      </div>

      {/* Value */}
      <div>
        {isLoading && <p className="text-text-muted text-sm tracking-wide">Fetching...</p>}
        {isError   && <p className="text-status-down text-sm tracking-wide">Read error</p>}
        {!isLoading && !isError && (
          <>
            <p className="value-primary">
              {fmtFee(currentFee)}<span className="text-2xl text-text-muted">%</span>
            </p>
            <p className="text-[11px] text-text-muted mt-1 tracking-wide font-mono">
              WAD: {currentFee?.toString() ?? '—'}
            </p>
          </>
        )}
      </div>

      {/* Range bar */}
      {enabled && !isLoading && (
        <div>
          <div className="flex justify-between text-[11px] text-text-muted mb-1.5 tracking-wide">
            <span>Min {fmtFee(minFee)}%</span>
            <span>Max {fmtFee(maxFee)}%</span>
          </div>
          <div className="w-full h-2 bg-border-subtle">
            <div
              className="h-full bg-status-warn transition-all duration-700"
              style={{ width: `${Math.max(2, rangePercent)}%` }}
            />
          </div>
          <p className="text-[10px] text-text-muted mt-1.5 tracking-wide">Position within bounds</p>
        </div>
      )}

      {/* Stats */}
      {enabled && !isLoading && (
        <div className="border-t border-border-subtle pt-4 grid grid-cols-2 gap-4">
          <div>
            <p className="label mb-0.5">Total Updates</p>
            <p className="text-xl font-bold text-text-primary font-mono tabular-nums">
              {totalUpdates?.toString() ?? '—'}
            </p>
          </div>
          <div>
            <p className="label mb-0.5">Mode</p>
            <p className="text-xl font-bold text-text-primary">
              {isPaused ? 'Static' : 'AI-Managed'}
            </p>
          </div>
        </div>
      )}

      {!enabled && (
        <p className="text-text-muted text-[11px] tracking-wide mt-auto">
          Set NEXT_PUBLIC_HOOK_ADDRESS to read contract
        </p>
      )}
    </div>
  );
}
