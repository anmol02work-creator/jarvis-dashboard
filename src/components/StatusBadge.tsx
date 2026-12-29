import React from 'react';

type Tone = 'cyan' | 'emerald' | 'amber' | 'rose' | 'indigo' | 'slate';

const TONE_MAP: Record<Tone, string> = {
  cyan: 'border-cyan-500/35 bg-cyan-500/10 text-cyan-300',
  emerald: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300',
  amber: 'border-amber-500/35 bg-amber-500/10 text-amber-300',
  rose: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  indigo: 'border-indigo-500/35 bg-indigo-500/10 text-indigo-300',
  slate: 'border-slate-600/40 bg-slate-700/20 text-slate-300',
};

const DOT_MAP: Record<Tone, string> = {
  cyan: 'bg-cyan-400',
  emerald: 'bg-emerald-400',
  amber: 'bg-amber-400',
  rose: 'bg-rose-400',
  indigo: 'bg-indigo-400',
  slate: 'bg-slate-400',
};

export const StatusBadge: React.FC<{
  label: string;
  tone?: Tone;
  pulse?: boolean;
}> = ({ label, tone = 'slate', pulse = false }) => (
  <span className={`hud-pill ${TONE_MAP[tone]}`}>
    <span className={`h-1.5 w-1.5 rounded-full ${DOT_MAP[tone]} ${pulse ? 'animate-pulse' : ''}`} />
    {label}
  </span>
);
