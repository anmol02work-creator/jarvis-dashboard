import React, { useState } from 'react';
import {
  Check,
  Copy,
  OctagonX,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { ACCEPTANCE_CRITERIA, FEATURE_FLAG_META } from '../data/jarvisData';
import { EmergencyStopState, FeatureFlags } from '../types/jarvis';

interface SafetyFlagsViewProps {
  flags: FeatureFlags;
  onToggleFlag: (key: keyof FeatureFlags) => void;
  onResetFlags: () => void;
  isModelAActive: boolean;
  isModelBActive: boolean;
  isGuardActive: boolean;
  emergencyStop: EmergencyStopState;
  onTriggerStop: (reason: string) => void;
  onResetStop: () => void;
}

export const SafetyFlagsView: React.FC<SafetyFlagsViewProps> = ({
  flags,
  onToggleFlag,
  onResetFlags,
  isModelAActive,
  isModelBActive,
  isGuardActive,
  emergencyStop,
  onTriggerStop,
  onResetStop,
}) => {
  const [copiedEnv, setCopiedEnv] = useState(false);

  const envSnippet = FEATURE_FLAG_META.map(
    (m) => `${m.envVar}=${flags[m.key] ? 'true' : 'false'}`
  ).join('\n');

  const handleCopyEnv = async () => {
    try {
      await navigator.clipboard.writeText(envSnippet);
      setCopiedEnv(true);
      setTimeout(() => setCopiedEnv(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="space-y-4 pb-6 animate-fade-in">
      {/* Emergency Stop Kill-Switch Card */}
      <div
        className={`hud-panel border p-5 transition ${
          emergencyStop.isStopped
            ? 'border-rose-500/70 bg-rose-950/25 shadow-hud-rose'
            : 'border-hud-border'
        }`}
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <OctagonX className={`h-5 w-5 ${emergencyStop.isStopped ? 'text-rose-400 animate-pulse' : 'text-emerald-400'}`} />
              <h1 className="font-display text-lg font-bold text-white">
                Emergency Kill-Switch &amp; Safety Control
              </h1>
              <StatusBadge
                label={emergencyStop.isStopped ? 'LATCHED — STOPPED' : 'ARMED & NOMINAL'}
                tone={emergencyStop.isStopped ? 'rose' : 'emerald'}
                pulse={emergencyStop.isStopped}
              />
            </div>
            <p className="font-mono text-[11px] text-slate-400">
              Lock file: <span className="text-slate-200">{emergencyStop.lockFile}</span> · Global hotkey:{' '}
              <span className="text-rose-300">{emergencyStop.hotkey}</span> · Fails closed on OSError
            </p>
            {emergencyStop.isStopped && (
              <p className="pt-1 font-mono text-xs text-rose-300">
                Reason: {emergencyStop.reason} (at {emergencyStop.triggeredAt})
              </p>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {emergencyStop.isStopped ? (
              <button
                onClick={onResetStop}
                className="inline-flex items-center gap-2 rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-4 py-2.5 font-mono text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/30"
              >
                <ShieldCheck className="h-4 w-4" />
                EXPLICIT RESET
              </button>
            ) : (
              <button
                onClick={() => onTriggerStop('Manual kill-switch activated from Safety panel')}
                className="inline-flex items-center gap-2 rounded-lg border border-rose-500/60 bg-rose-500/20 px-4 py-2.5 font-mono text-xs font-semibold text-rose-200 transition hover:bg-rose-500/35 hover:shadow-hud-rose"
              >
                <ShieldAlert className="h-4 w-4" />
                TRIGGER EMERGENCY STOP
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Feature Flags Matrix + Truth Table */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="hud-panel p-4 xl:col-span-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-cyan-400" />
              <h2 className="font-display text-sm font-semibold text-white">
                IntegrationFeatureFlags (8-Flag Matrix)
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onResetFlags}
                className="inline-flex items-center gap-1 rounded border border-hud-border bg-obsidian-900 px-2.5 py-1 font-mono text-[10px] text-slate-300 hover:text-white"
              >
                <RotateCcw className="h-3 w-3" /> RESET
              </button>
              <button
                onClick={handleCopyEnv}
                className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 font-mono text-[10px] font-semibold text-cyan-200 hover:bg-cyan-500/25"
              >
                {copiedEnv ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copiedEnv ? 'COPIED .ENV' : 'COPY .ENV'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {FEATURE_FLAG_META.map((meta) => {
              const active = flags[meta.key];
              return (
                <div
                  key={meta.key}
                  className={`flex items-start justify-between gap-3 rounded-lg border p-3 transition ${
                    active
                      ? 'border-cyan-500/40 bg-cyan-500/5'
                      : 'border-hud-border/70 bg-obsidian-900/50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs font-semibold text-white">{meta.label}</span>
                    </div>
                    <div className="mt-0.5 truncate font-mono text-[9px] text-cyan-300/80">
                      {meta.envVar}
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-slate-400">{meta.description}</p>
                  </div>

                  <button
                    onClick={() => onToggleFlag(meta.key)}
                    className={`mt-0.5 h-5 w-9 shrink-0 rounded-full border transition ${
                      active
                        ? 'border-cyan-400/70 bg-cyan-500/30'
                        : 'border-slate-600 bg-obsidian-950'
                    }`}
                    aria-label={`Toggle ${meta.label}`}
                  >
                    <span
                      className={`block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
                        active ? 'translate-x-4' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Truth Table + .env export */}
        <div className="hud-panel flex flex-col gap-3 p-4 xl:col-span-4">
          <h3 className="font-display text-sm font-semibold text-white">Runtime Contract Evaluation</h3>
          <div className="space-y-2 font-mono text-xs">
            <div className="flex items-center justify-between rounded-lg bg-obsidian-900/70 px-3 py-2">
              <span className="text-slate-300">is_model_a_active()</span>
              <StatusBadge label={isModelAActive ? 'TRUE' : 'FALSE'} tone={isModelAActive ? 'emerald' : 'slate'} />
            </div>
            <div className="flex items-center justify-between rounded-lg bg-obsidian-900/70 px-3 py-2">
              <span className="text-slate-300">is_model_b_active()</span>
              <StatusBadge label={isModelBActive ? 'TRUE' : 'FALSE'} tone={isModelBActive ? 'emerald' : 'slate'} />
            </div>
            <div className="flex items-center justify-between rounded-lg bg-obsidian-900/70 px-3 py-2">
              <span className="text-slate-300">is_guard_active()</span>
              <StatusBadge label={isGuardActive ? 'TRUE' : 'FALSE'} tone={isGuardActive ? 'emerald' : 'slate'} />
            </div>
          </div>

          <div className="flex-1">
            <div className="hud-label mb-1">Generated .env Export</div>
            <pre className="h-[155px] overflow-auto rounded-lg border border-hud-border bg-obsidian-950 p-2.5 font-mono text-[10px] leading-relaxed text-cyan-200/90">
              {envSnippet}
            </pre>
          </div>
        </div>
      </div>

      {/* Phase 4 AC-01 to AC-16 Audit Matrix */}
      <div className="hud-panel p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-semibold text-white">
              Phase 4 Acceptance Criteria Audit (AC-01 → AC-16)
            </h2>
            <p className="text-[11px] text-slate-400">
              Synced from <span className="font-mono text-slate-300">PHASE4_REGRESSION_AUDIT.md</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge label="14 PASS" tone="emerald" />
            <StatusBadge label="1 PARTIAL" tone="amber" />
            <StatusBadge label="1 OPEN" tone="rose" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-4">
          {ACCEPTANCE_CRITERIA.map((ac) => (
            <div
              key={ac.id}
              className="rounded-lg border border-hud-border/60 bg-obsidian-900/55 p-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-white">{ac.id}</span>
                <StatusBadge
                  label={ac.status}
                  tone={ac.status === 'PASS' ? 'emerald' : ac.status === 'PARTIAL' ? 'amber' : 'rose'}
                />
              </div>
              <p className="mt-1 text-[11px] leading-snug text-slate-300">{ac.criterion}</p>
              <div className="mt-1 truncate font-mono text-[9px] text-slate-500">{ac.evidence}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
