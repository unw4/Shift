'use client';

interface Props {
  label:     string | null;
  timestamp: number | null;
}

type Regime = 'LOW' | 'MEDIUM' | 'HIGH';

const CONFIG: Record<Regime, {
  color: string; border: string; bg: string; desc: string; feeHint: string;
}> = {
  LOW: {
    color:   'text-status-up',
    border:  'border-status-up/40',
    bg:      'bg-status-up/8',
    desc:    'Calm market conditions. Thin spreads, high LP efficiency.',
    feeHint: 'Target fee: 0.05%',
  },
  MEDIUM: {
    color:   'text-status-warn',
    border:  'border-status-warn/40',
    bg:      'bg-status-warn/8',
    desc:    'Normal market activity. Balanced fee/volume tradeoff.',
    feeHint: 'Target fee: 1.00%',
  },
  HIGH: {
    color:   'text-status-down',
    border:  'border-status-down/40',
    bg:      'bg-status-down/8',
    desc:    'Elevated volatility. Higher fee protects LP positions.',
    feeHint: 'Target fee: 3.00%',
  },
};

const timeAgo = (unix: number) => {
  const diff = Math.floor(Date.now() / 1000) - unix;
  if (diff < 60)   return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
};

const SEGMENTS: Regime[] = ['LOW', 'MEDIUM', 'HIGH'];

export function VolatilityStatus({ label, timestamp }: Props) {
  const regime = (label && label in CONFIG) ? label as Regime : null;
  const cfg    = regime ? CONFIG[regime] : null;

  return (
    <div className="card h-full flex flex-col gap-5">
      <span className="label mb-0">Volatility Regime</span>

      {!regime && (
        <div>
          <p className="value-primary text-text-muted">—</p>
          <p className="text-[11px] text-text-muted tracking-wide mt-1">
            Awaiting first AI update
          </p>
        </div>
      )}

      {regime && cfg && (
        <>
          <div>
            <p className={`value-primary ${cfg.color}`}>{regime}</p>
            <p className="text-[11px] text-text-muted mt-1 tracking-wide font-mono">{cfg.feeHint}</p>
          </div>

          {/* 3-segment regime indicator */}
          <div className="flex gap-1">
            {SEGMENTS.map((seg) => {
              const active  = seg === regime;
              const segCfg  = CONFIG[seg];
              return (
                <div
                  key={seg}
                  className={`
                    flex-1 border py-2 text-center text-[10px] font-semibold tracking-[0.06em] transition-colors
                    ${active
                      ? `${segCfg.border} ${segCfg.color} ${segCfg.bg}`
                      : 'border-border-subtle text-text-muted bg-surface'
                    }
                  `}
                >
                  {seg}
                </div>
              );
            })}
          </div>

          <p className="text-[11px] text-text-secondary leading-relaxed">{cfg.desc}</p>

          {timestamp && (
            <div className="border-t border-border-subtle pt-4">
              <p className="label mb-0.5">Last Update</p>
              <p className="text-xl font-bold text-text-primary">{timeAgo(timestamp)}</p>
              <p className="text-[11px] text-text-muted mt-0.5 font-mono tabular-nums">
                {new Date(timestamp * 1000).toLocaleString('en-US', { hour12: false })}
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
