import React from 'react';

interface NeuralCoreOrbProps {
  stopped: boolean;
  guardStatus: 'CONSISTENT' | 'WARNING' | 'MISMATCH' | 'REPLAN_REQUIRED';
  size?: number;
}

export const NeuralCoreOrb: React.FC<NeuralCoreOrbProps> = ({
  stopped,
  guardStatus,
  size = 148,
}) => {
  const palette = stopped
    ? { primary: '#F43F5E', secondary: '#FB7185', glow: 'rgba(244,63,94,0.35)', label: 'HALTED' }
    : guardStatus === 'REPLAN_REQUIRED' || guardStatus === 'MISMATCH'
      ? { primary: '#F43F5E', secondary: '#F59E0B', glow: 'rgba(244,63,94,0.28)', label: 'GUARD ALERT' }
      : guardStatus === 'WARNING'
        ? { primary: '#F59E0B', secondary: '#22D3EE', glow: 'rgba(245,158,11,0.26)', label: 'ADVISORY' }
        : { primary: '#22D3EE', secondary: '#34D399', glow: 'rgba(34,211,238,0.32)', label: 'PROACTIVE' };

  return (
    <div
      className="relative flex items-center justify-center select-none"
      style={{ width: size, height: size }}
    >
      {/* Ambient glow */}
      <div
        className="absolute inset-0 rounded-full blur-2xl transition-colors duration-500"
        style={{ background: palette.glow }}
      />
      {/* Rotating tactical SVG rings */}
      <svg
        viewBox="0 0 200 200"
        className={`relative h-full w-full ${stopped ? '' : 'animate-spin-slow'}`}
      >
        <defs>
          <radialGradient id="coreGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={palette.primary} stopOpacity="0.9" />
            <stop offset="55%" stopColor={palette.secondary} stopOpacity="0.28" />
            <stop offset="100%" stopColor={palette.primary} stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle
          cx="100"
          cy="100"
          r="92"
          fill="none"
          stroke={palette.primary}
          strokeOpacity="0.22"
          strokeWidth="1"
          strokeDasharray="4 6"
        />
        <circle
          cx="100"
          cy="100"
          r="78"
          fill="none"
          stroke={palette.primary}
          strokeOpacity="0.65"
          strokeWidth="2"
          strokeDasharray="68 42 22 42"
          strokeLinecap="round"
        />
        <circle
          cx="100"
          cy="100"
          r="62"
          fill="none"
          stroke={palette.secondary}
          strokeOpacity="0.45"
          strokeWidth="1.5"
          strokeDasharray="18 14"
        />
        {/* Cardinal tick marks */}
        {[0, 90, 180, 270].map((deg) => (
          <line
            key={deg}
            x1="100"
            y1="8"
            x2="100"
            y2="18"
            stroke={palette.primary}
            strokeWidth="2"
            strokeOpacity="0.8"
            transform={`rotate(${deg} 100 100)`}
          />
        ))}
        <circle cx="100" cy="100" r="46" fill="url(#coreGrad)" />
      </svg>

      {/* Inner static core readout */}
      <div className="pointer-events-none absolute flex flex-col items-center justify-center text-center">
        <span
          className="h-2.5 w-2.5 rounded-full mb-1.5"
          style={{
            backgroundColor: palette.primary,
            boxShadow: `0 0 12px ${palette.primary}`,
          }}
        />
        <span className="font-mono text-[9px] font-semibold tracking-[0.2em] text-slate-100">
          {palette.label}
        </span>
        <span className="font-mono text-[8px] tracking-widest text-slate-400">
          CORE v3
        </span>
      </div>
    </div>
  );
};
