'use client';

import { useReadContracts } from 'wagmi';
import { SHIFT_AMM_HOOK_ABI } from '@/lib/abi';

interface Props {
  hookAddress?: `0x${string}`;
}

const shortAddr = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

export function AgentStatus({ hookAddress }: Props) {
  const enabled = !!hookAddress;

  const { data, isLoading } = useReadContracts({
    contracts: [
      { address: hookAddress!, abi: SHIFT_AMM_HOOK_ABI, functionName: 'aiAgent'      },
      { address: hookAddress!, abi: SHIFT_AMM_HOOK_ABI, functionName: 'paused'       },
      { address: hookAddress!, abi: SHIFT_AMM_HOOK_ABI, functionName: 'totalUpdates' },
    ],
    query: { enabled, refetchInterval: 5_000 },
  });

  const aiAgent      = data?.[0]?.result as `0x${string}` | undefined;
  const isPaused     = data?.[1]?.result as boolean | undefined;
  const totalUpdates = data?.[2]?.result as bigint | undefined;

  const statusColor  = isPaused ? 'text-status-down' : 'text-status-up';
  const statusBorder = isPaused ? 'border-status-down/40' : 'border-status-up/40';
  const statusLabel  = isPaused ? 'Paused' : 'Active';
  const dotClass     = isPaused ? 'bg-status-down' : 'bg-status-up animate-blink';

  return (
    <div className="card h-full flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <span className="label mb-0">Agent Status</span>
        {!isLoading && enabled && (
          <span className={`badge ${statusBorder} ${statusColor}`}>
            <span className={`inline-block w-1.5 h-1.5 mr-1 ${dotClass}`} />
            {statusLabel}
          </span>
        )}
      </div>

      {isLoading && (
        <p className="text-text-muted text-sm tracking-wide">Fetching…</p>
      )}

      {!isLoading && enabled && (
        <>
          <div>
            <p className={`text-4xl font-bold font-mono tabular-nums ${statusColor}`}>
              {isPaused ? 'OFF' : 'ON'}
            </p>
            <p className={`text-[13px] font-semibold mt-1 tracking-wide ${isPaused ? 'text-text-muted' : 'text-status-warn'}`}>
              {isPaused ? 'Fallback to static fees' : 'Cluck!'}
            </p>
          </div>

          <div className="border-t border-border-subtle pt-4 flex flex-col gap-3">
            <div>
              <p className="label mb-0.5">Agent Wallet</p>
              <p className="text-[13px] font-mono text-text-primary tracking-wide">
                {aiAgent ? (
                  <a
                    href={`https://testnet.monadexplorer.com/address/${aiAgent}`}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-status-warn transition-colors"
                  >
                    {shortAddr(aiAgent)} ↗
                  </a>
                ) : '—'}
              </p>
            </div>
            <div>
              <p className="label mb-0.5">Total Fee Updates</p>
              <p className="text-xl font-bold font-mono text-text-primary tabular-nums">
                {totalUpdates?.toString() ?? '—'}
              </p>
            </div>
          </div>
        </>
      )}

      {!enabled && (
        <p className="text-text-muted text-[11px] tracking-wide mt-auto">
          Set NEXT_PUBLIC_HOOK_ADDRESS to read contract
        </p>
      )}
    </div>
  );
}
