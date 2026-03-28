'use client';

type Regime = 'LOW' | 'MEDIUM' | 'HIGH' | null;

interface Props {
  regime: Regime;
}

function SleepEyes() {
  return (
    <>
      {/* Closed eyelids — downward arcs */}
      <path d="M 46 52 Q 54 59 62 52" stroke="#1a1a1a" strokeWidth="3.5" fill="none" strokeLinecap="round"/>
      <path d="M 78 52 Q 86 59 94 52" stroke="#1a1a1a" strokeWidth="3.5" fill="none" strokeLinecap="round"/>
      {/* Rosy cheeks */}
      <ellipse cx="47" cy="60" rx="8" ry="5" fill="#FF9ECC" opacity="0.3"/>
      <ellipse cx="93" cy="60" rx="8" ry="5" fill="#FF9ECC" opacity="0.3"/>
    </>
  );
}

function MusicEyes() {
  return (
    <>
      {/* Happy upward-arc eyes */}
      <path d="M 46 54 Q 54 46 62 54" stroke="#1a1a1a" strokeWidth="3.5" fill="none" strokeLinecap="round"/>
      <path d="M 78 54 Q 86 46 94 54" stroke="#1a1a1a" strokeWidth="3.5" fill="none" strokeLinecap="round"/>
      {/* Headphone arc */}
      <path d="M 34 55 Q 34 24 70 24 Q 106 24 106 55"
            stroke="#333" strokeWidth="6" fill="none" strokeLinecap="round"/>
      {/* Headphone pads */}
      <rect x="26" y="48" width="14" height="18" fill="#333"/>
      <rect x="100" y="48" width="14" height="18" fill="#333"/>
      <rect x="28" y="50" width="10" height="14" fill="#555" opacity="0.8"/>
      <rect x="102" y="50" width="10" height="14" fill="#555" opacity="0.8"/>
    </>
  );
}

function HighEyes() {
  return (
    <>
      {/* Squinting intense eyes */}
      <path d="M 44 52 Q 54 45 64 52" stroke="#1a1a1a" strokeWidth="3" fill="none" strokeLinecap="round"/>
      <path d="M 44 55 Q 54 62 64 55" stroke="#1a1a1a" strokeWidth="3" fill="none" strokeLinecap="round"/>
      <path d="M 76 52 Q 86 45 96 52" stroke="#1a1a1a" strokeWidth="3" fill="none" strokeLinecap="round"/>
      <path d="M 76 55 Q 86 62 96 55" stroke="#1a1a1a" strokeWidth="3" fill="none" strokeLinecap="round"/>
      {/* Angry brows */}
      <path d="M 44 44 Q 54 40 64 44" stroke="#1a1a1a" strokeWidth="3" fill="none" strokeLinecap="round"/>
      <path d="M 76 44 Q 86 40 96 44" stroke="#1a1a1a" strokeWidth="3" fill="none" strokeLinecap="round"/>
    </>
  );
}

function NeutralEyes() {
  return (
    <>
      <circle cx="54" cy="50" r="7" fill="white"/>
      <circle cx="86" cy="50" r="7" fill="white"/>
      <circle cx="56" cy="49" r="3.5" fill="#1a1a1a"/>
      <circle cx="88" cy="49" r="3.5" fill="#1a1a1a"/>
      <circle cx="54" cy="46" r="1.5" fill="white"/>
      <circle cx="86" cy="46" r="1.5" fill="white"/>
    </>
  );
}

export function ClaudeMascot({ regime }: Props) {
  const bodyStyle: React.CSSProperties = {
    animation:
      regime === 'LOW'    ? 'sleepBob 2.8s ease-in-out infinite' :
      regime === 'HIGH'   ? 'chickenLay 0.9s ease-in-out infinite' :
      regime === 'MEDIUM' ? 'gentleSway 3.5s ease-in-out infinite' :
      'none',
    transformOrigin: '70px 128px',
    display: 'block',
  };

  const statusText =
    regime === 'LOW'    ? 'Having a nap...' :
    regime === 'MEDIUM' ? 'Vibing to the market ♪' :
    regime === 'HIGH'   ? 'LAYING EGGS IN PANIC!!!' :
    'Waiting for data...';

  const textClass =
    regime === 'HIGH'   ? 'text-status-down animate-pulse' :
    regime === 'MEDIUM' ? 'text-status-warn' :
    'text-text-muted';

  return (
    <div className="card flex flex-col items-center justify-center gap-4 relative overflow-hidden min-h-[220px]">
      <span className="label mb-0 self-start">Shifty</span>

      {/* Container for mascot + floating particles */}
      <div className="relative flex items-center justify-center" style={{ width: 150, height: 150 }}>
        <svg
          viewBox="0 0 140 158"
          width="130"
          height="130"
          style={bodyStyle}
        >
          {/* ── Tail feathers ── */}
          <path d="M 108 86 Q 130 66 124 46 Q 116 72 106 84" fill="#E6A800"/>
          <path d="M 111 93 Q 135 80 130 58 Q 120 78 110 92" fill="#E6A800"/>

          {/* ── HIGH: Egg (rendered before body → appears behind it) ── */}
          {regime === 'HIGH' && (
            <g style={{ animation: 'eggDrop 0.95s ease-in infinite' }}>
              <ellipse cx="70" cy="130" rx="9" ry="11"
                       fill="white" stroke="#d4d4d4" strokeWidth="1"/>
            </g>
          )}

          {/* ── Body ── */}
          <ellipse cx="70" cy="103" rx="40" ry="33" fill="#F5C518"/>

          {/* ── Wings ── */}
          <ellipse cx="30" cy="104" rx="11" ry="20" fill="#E6A800"
                   transform="rotate(-12 30 104)"/>
          <ellipse cx="110" cy="104" rx="11" ry="20" fill="#E6A800"
                   transform="rotate(12 110 104)"/>

          {/* ── Head ── */}
          <circle cx="70" cy="57" r="27" fill="#F5C518"/>

          {/* ── Comb (3 red bumps) ── */}
          <path d="M 52 37 Q 56 22 63 33 Q 66 18 70 29 Q 74 17 78 31 Q 84 21 87 35"
                fill="#E53535"/>

          {/* ── Eyes (state-based) ── */}
          {!regime             && <NeutralEyes />}
          {regime === 'LOW'    && <SleepEyes />}
          {regime === 'MEDIUM' && <MusicEyes />}
          {regime === 'HIGH'   && <HighEyes />}

          {/* ── Wattle ── */}
          <ellipse cx="84" cy="74" rx="7" ry="9" fill="#E53535"/>

          {/* ── Beak ── */}
          <path d="M 76 63 L 98 68 L 76 73 Z" fill="#FF8C00"/>

          {/* ── Legs ── */}
          <rect x="54" y="133" width="8" height="18" fill="#FF8C00"/>
          <rect x="78" y="133" width="8" height="18" fill="#FF8C00"/>
          {/* Toes */}
          <rect x="42" y="148" width="22" height="5" fill="#FF8C00"/>
          <rect x="66" y="148" width="22" height="5" fill="#FF8C00"/>
        </svg>

        {/* ── ZZZ (LOW / SLEEPING) ── */}
        {regime === 'LOW' && (
          <>
            <span className="absolute pointer-events-none font-black text-white/70 select-none"
                  style={{ top: 14, right: 2, fontSize: 14, animation: 'zzzFloat 2.4s ease-out infinite' }}>
              z
            </span>
            <span className="absolute pointer-events-none font-black text-white/70 select-none"
                  style={{ top: 2, right: 18, fontSize: 19, animation: 'zzzFloat 2.4s ease-out infinite 0.8s' }}>
              z
            </span>
            <span className="absolute pointer-events-none font-black text-white/70 select-none"
                  style={{ top: -10, right: 5, fontSize: 26, animation: 'zzzFloat 2.4s ease-out infinite 1.6s' }}>
              Z
            </span>
          </>
        )}

        {/* ── MUSIC NOTES (MEDIUM) ── */}
        {regime === 'MEDIUM' && (
          <>
            <span className="absolute pointer-events-none text-white/80 select-none"
                  style={{ top: 4, right: -2, fontSize: 22, animation: 'noteFloat 2.8s ease-out infinite' }}>
              ♪
            </span>
            <span className="absolute pointer-events-none text-white/80 select-none"
                  style={{ top: 22, right: -12, fontSize: 18, animation: 'noteFloat 2.8s ease-out infinite 1.4s' }}>
              ♫
            </span>
          </>
        )}

        {/* ── EXCLAMATIONS (HIGH) ── */}
        {regime === 'HIGH' && (
          <>
            <span className="absolute pointer-events-none font-black text-status-down select-none"
                  style={{ top: -2, left: 4, fontSize: 26, animation: 'exclaimBounce 0.35s ease-in-out infinite alternate' }}>
              !
            </span>
            <span className="absolute pointer-events-none font-black text-status-down select-none"
                  style={{ top: -2, right: 4, fontSize: 26, animation: 'exclaimBounce 0.35s ease-in-out infinite alternate-reverse' }}>
              !
            </span>
          </>
        )}
      </div>

      <p className={`text-[12px] font-semibold tracking-wide text-center ${textClass}`}>
        {statusText}
      </p>
    </div>
  );
}
