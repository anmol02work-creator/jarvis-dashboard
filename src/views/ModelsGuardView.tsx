import React, { useMemo, useState } from 'react';
import { Brain, Plus, Search, Shield, Trash2 } from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { MODEL_A_METRICS, MODEL_B_METRICS, RETRIEVAL_CORPUS } from '../data/jarvisData';
import { evaluateGuardPolicy } from '../hooks/useJarvisTelemetry';
import { ChangedResource, FeatureFlags } from '../types/jarvis';

interface ModelsGuardViewProps {
  flags: FeatureFlags;
  changedResources: ChangedResource[];
  onAddResource: (item: ChangedResource) => void;
  onRemoveResource: (id: string) => void;
}

export const ModelsGuardView: React.FC<ModelsGuardViewProps> = ({
  flags,
  changedResources,
  onAddResource,
  onRemoveResource,
}) => {
  const [query, setQuery] = useState('audit architecture pytest');
  const [simProb, setSimProb] = useState(0.42);
  const [threshold, setThreshold] = useState(MODEL_B_METRICS.threshold);
  const [newResName, setNewResName] = useState('chrome.exe');
  const [newResType, setNewResType] = useState<ChangedResource['type']>('APPLICATION');
  const [newResChange, setNewResChange] = useState<ChangedResource['change']>('MISSING');

  const rankedResults = useMemo(() => {
    const terms = query
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length > 1);
    return RETRIEVAL_CORPUS.map((doc) => {
      const hay = `${doc.goal} ${doc.domain} ${doc.matchedApps.join(' ')}`.toLowerCase();
      const hits = terms.filter((t) => hay.includes(t)).length;
      const adjScore = Math.min(0.99, Math.max(0.28, doc.score - 0.1 + hits * 0.08));
      return { ...doc, adjScore };
    }).sort((a, b) => b.adjScore - a.adjScore);
  }, [query]);

  const guardEval = evaluateGuardPolicy(
    simProb,
    threshold,
    flags,
    changedResources.some((r) => r.change === 'MISSING')
  );

  const handleAddDiff = (e: React.FormEvent) => {
    e.preventDefault();
    const id = newResName.trim();
    if (!id) return;
    onAddResource({
      type: newResType,
      identifier: id,
      change: newResChange,
      severity: newResChange === 'MISSING' ? 'MODERATE' : 'LOW',
    });
    setNewResName('');
  };

  return (
    <div className="space-y-4 pb-6 animate-fade-in">
      <div className="hud-panel p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Brain className="h-4 w-4 text-indigo-400" />
              <h1 className="font-display text-lg font-bold text-white">
                Model A &amp; Model B Intelligence Lab
              </h1>
              <StatusBadge label="GROUNDED IN EVAL JSON" tone="cyan" />
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Model A stays strictly advisory · Model B produces evidence + Deterministic Diff · Consistency Guard enforces explicit policy.
            </p>
          </div>
        </div>
      </div>

      {/* Two-column Model A & Model B Panels */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {/* MODEL A */}
        <div className="hud-panel space-y-4 p-4">
          <div className="flex items-center justify-between border-b border-hud-border/60 pb-3">
            <div>
              <span className="hud-label text-indigo-300">Model A · Goal-Conditioned Retrieval</span>
              <h2 className="font-display text-base font-bold text-white">
                {MODEL_A_METRICS.version}
              </h2>
            </div>
            <StatusBadge
              label={flags.model_a_enabled ? (flags.model_a_advisory_mode ? 'ADVISORY ON' : 'LOGGING ONLY') : 'DISABLED'}
              tone={flags.model_a_enabled ? 'indigo' : 'slate'}
            />
          </div>

          <div className="grid grid-cols-4 gap-2 text-center">
            <div className="rounded-lg bg-obsidian-900/70 p-2.5">
              <div className="font-display text-lg font-bold text-indigo-300">
                {MODEL_A_METRICS.recallAt1.toFixed(2)}
              </div>
              <div className="font-mono text-[9px] uppercase text-slate-400">R@1</div>
            </div>
            <div className="rounded-lg bg-obsidian-900/70 p-2.5">
              <div className="font-display text-lg font-bold text-indigo-300">
                {MODEL_A_METRICS.mrr.toFixed(2)}
              </div>
              <div className="font-mono text-[9px] uppercase text-slate-400">MRR</div>
            </div>
            <div className="rounded-lg bg-obsidian-900/70 p-2.5">
              <div className="font-display text-lg font-bold text-cyan-300">
                {MODEL_A_METRICS.meanLatencyMs}ms
              </div>
              <div className="font-mono text-[9px] uppercase text-slate-400">Mean CPU</div>
            </div>
            <div className="rounded-lg bg-obsidian-900/70 p-2.5">
              <div className="font-display text-lg font-bold text-slate-200">
                {MODEL_A_METRICS.evalSampleCount}
              </div>
              <div className="font-mono text-[9px] uppercase text-slate-400">Eval Set</div>
            </div>
          </div>

          {/* Interactive Retrieval Query Simulator */}
          <div>
            <label className="hud-label mb-1.5 block">Simulate Advisory Retrieval Query</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-indigo-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full rounded-lg border border-hud-border bg-obsidian-950/80 py-2 pl-8 pr-3 font-mono text-xs text-slate-100 outline-none focus:border-indigo-400/70"
                placeholder="Type a user goal to rank historical workflows..."
              />
            </div>

            <div className="mt-3 space-y-2">
              {rankedResults.map((item, idx) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-hud-border/70 bg-obsidian-900/60 p-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-indigo-300">
                        #{idx + 1}
                      </span>
                      <span className="truncate font-mono text-[11px] font-semibold text-white">
                        {item.id}
                      </span>
                      <StatusBadge label={item.domain} tone="slate" />
                    </div>
                    <span className="font-mono text-xs font-bold text-cyan-300">
                      {(item.adjScore * 100).toFixed(0)}%
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-300">{item.goal}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    {item.continuationNodes.map((n) => (
                      <code key={n} className="rounded bg-obsidian-950 px-1.5 py-0.5 font-mono text-[9px] text-indigo-200">
                        → {n}
                      </code>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* MODEL B */}
        <div className="hud-panel space-y-4 p-4">
          <div className="flex items-center justify-between border-b border-hud-border/60 pb-3">
            <div>
              <span className="hud-label text-cyan-300">Model B · State Mismatch Classifier</span>
              <h2 className="font-display text-base font-bold text-white">
                {MODEL_B_METRICS.version}
              </h2>
            </div>
            <StatusBadge
              label={flags.model_b_enabled ? 'CLASSIFIER READY' : 'DISABLED'}
              tone={flags.model_b_enabled ? 'cyan' : 'slate'}
            />
          </div>

          <div className="grid grid-cols-4 gap-2 text-center">
            <div className="rounded-lg bg-obsidian-900/70 p-2.5">
              <div className="font-display text-lg font-bold text-emerald-400">
                {(MODEL_B_METRICS.accuracy * 100).toFixed(2)}%
              </div>
              <div className="font-mono text-[9px] uppercase text-slate-400">Accuracy</div>
            </div>
            <div className="rounded-lg bg-obsidian-900/70 p-2.5">
              <div className="font-display text-lg font-bold text-cyan-300">
                {MODEL_B_METRICS.f1.toFixed(4)}
              </div>
              <div className="font-mono text-[9px] uppercase text-slate-400">F1 Score</div>
            </div>
            <div className="rounded-lg bg-obsidian-900/70 p-2.5">
              <div className="font-display text-lg font-bold text-indigo-300">
                {MODEL_B_METRICS.rocAuc.toFixed(4)}
              </div>
              <div className="font-mono text-[9px] uppercase text-slate-400">ROC-AUC</div>
            </div>
            <div className="rounded-lg bg-obsidian-900/70 p-2.5">
              <div className="font-display text-lg font-bold text-amber-300">
                {MODEL_B_METRICS.precision.toFixed(2)}
              </div>
              <div className="font-mono text-[9px] uppercase text-slate-400">Precision</div>
            </div>
          </div>

          {/* Confusion Matrix + Baselines */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-hud-border/70 bg-obsidian-900/60 p-3">
              <div className="hud-label mb-2">Confusion Matrix (n=132)</div>
              <div className="grid grid-cols-2 gap-1.5 text-center font-mono text-xs">
                <div className="rounded bg-emerald-500/15 border border-emerald-500/30 p-2">
                  <div className="text-base font-bold text-emerald-300">{MODEL_B_METRICS.confusion.TP}</div>
                  <div className="text-[9px] text-emerald-200/80">TP (Mismatch)</div>
                </div>
                <div className="rounded bg-rose-500/10 border border-rose-500/20 p-2">
                  <div className="text-base font-bold text-slate-200">{MODEL_B_METRICS.confusion.FP}</div>
                  <div className="text-[9px] text-slate-400">FP (0% FPR)</div>
                </div>
                <div className="rounded bg-amber-500/10 border border-amber-500/20 p-2">
                  <div className="text-base font-bold text-amber-300">{MODEL_B_METRICS.confusion.FN}</div>
                  <div className="text-[9px] text-amber-200/80">FN (3.0%)</div>
                </div>
                <div className="rounded bg-cyan-500/15 border border-cyan-500/30 p-2">
                  <div className="text-base font-bold text-cyan-300">{MODEL_B_METRICS.confusion.TN}</div>
                  <div className="text-[9px] text-cyan-200/80">TN (Match)</div>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-hud-border/70 bg-obsidian-900/60 p-3">
              <div className="hud-label mb-2">Baseline Comparison</div>
              <div className="space-y-2">
                {MODEL_B_METRICS.baselines.map((b) => (
                  <div key={b.name}>
                    <div className="flex justify-between font-mono text-[10px]">
                      <span className="text-slate-300">{b.name}</span>
                      <span className="text-cyan-300">{(b.acc * 100).toFixed(2)}%</span>
                    </div>
                    <div className="mt-0.5 h-1.5 w-full rounded-full bg-obsidian-750">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-cyan-400"
                        style={{ width: `${b.acc * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Interactive Guard Simulator */}
          <div className="rounded-lg border border-cyan-500/30 bg-obsidian-950/80 p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-white">
                <Shield className="h-3.5 w-3.5 text-cyan-400" />
                Live Consistency Guard Simulator
              </span>
              <StatusBadge
                label={`${guardEval.status} → ${guardEval.action}`}
                tone={
                  guardEval.action === 'PROCEED'
                    ? 'emerald'
                    : guardEval.action === 'WARN'
                      ? 'amber'
                      : 'rose'
                }
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <div className="flex justify-between font-mono text-[10px] text-slate-400">
                  <span>Mismatch Probability</span>
                  <span className="text-cyan-300">{simProb.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={simProb}
                  onChange={(e) => setSimProb(parseFloat(e.target.value))}
                  className="mt-1 w-full accent-cyan-400"
                />
              </div>
              <div>
                <div className="flex justify-between font-mono text-[10px] text-slate-400">
                  <span>Threshold (τ)</span>
                  <span className="text-amber-300">{threshold.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min="0.1"
                  max="0.9"
                  step="0.05"
                  value={threshold}
                  onChange={(e) => setThreshold(parseFloat(e.target.value))}
                  className="mt-1 w-full accent-amber-400"
                />
              </div>
            </div>

            <p className="mt-2 font-mono text-[11px] text-slate-300">
              Decision: <span className={guardEval.canProceed ? 'text-emerald-400' : 'text-rose-400'}>
                can_proceed={String(guardEval.canProceed)}
              </span>{' '}
              — {guardEval.rationale}
            </p>
          </div>
        </div>
      </div>

      {/* Deterministic Changed Resources Panel */}
      <div className="hud-panel p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-semibold text-white">
              Deterministic State Diff Checker
            </h3>
            <p className="text-[11px] text-slate-400">
              Hard resource differences cannot be negated by a model response claiming mismatch=False.
            </p>
          </div>

          <form onSubmit={handleAddDiff} className="flex flex-wrap items-center gap-2">
            <select
              value={newResType}
              onChange={(e) => setNewResType(e.target.value as ChangedResource['type'])}
              className="rounded border border-hud-border bg-obsidian-950 px-2 py-1 font-mono text-[11px] text-slate-200"
            >
              <option value="APPLICATION">APPLICATION</option>
              <option value="FILE">FILE</option>
              <option value="BROWSER_TAB">BROWSER_TAB</option>
              <option value="PROCESS">PROCESS</option>
            </select>
            <select
              value={newResChange}
              onChange={(e) => setNewResChange(e.target.value as ChangedResource['change'])}
              className="rounded border border-hud-border bg-obsidian-950 px-2 py-1 font-mono text-[11px] text-slate-200"
            >
              <option value="MISSING">MISSING</option>
              <option value="ADDED">ADDED</option>
            </select>
            <input
              value={newResName}
              onChange={(e) => setNewResName(e.target.value)}
              placeholder="Resource identifier"
              className="w-40 rounded border border-hud-border bg-obsidian-950 px-2 py-1 font-mono text-[11px] text-slate-200 outline-none focus:border-cyan-400/60"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 font-mono text-[10px] font-semibold text-cyan-200 hover:bg-cyan-500/25"
            >
              <Plus className="h-3 w-3" /> INJECT DIFF
            </button>
          </form>
        </div>

        <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
          {changedResources.map((r) => (
            <div
              key={`${r.type}-${r.identifier}`}
              className="flex items-center justify-between gap-2 rounded-lg border border-hud-border/70 bg-obsidian-900/60 px-3 py-2"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <StatusBadge label={r.change} tone={r.change === 'MISSING' ? 'rose' : 'emerald'} />
                  <span className="font-mono text-[9px] text-slate-400">{r.type}</span>
                </div>
                <div className="mt-1 truncate font-mono text-xs text-slate-100">{r.identifier}</div>
              </div>
              <button
                onClick={() => onRemoveResource(r.identifier)}
                className="rounded p-1 text-slate-500 hover:bg-slate-800 hover:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
