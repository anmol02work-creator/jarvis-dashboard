import React, { useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  Cpu,
  GitBranch,
  HardDrive,
  Play,
  Send,
  ShieldAlert,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { NeuralCoreOrb } from '../components/NeuralCoreOrb';
import { Sparkline } from '../components/Sparkline';
import { StatusBadge } from '../components/StatusBadge';
import { MODEL_A_METRICS, MODEL_B_METRICS, REPO_META } from '../data/jarvisData';
import {
  DagNode,
  DesktopAgentInfo,
  EmergencyStopState,
  GuardStatus,
  MemoryRecord,
  NavView,
  ProactiveSuggestion,
} from '../types/jarvis';

interface OverviewViewProps {
  cpuSeries: number[];
  memSeries: number[];
  latencySeries: number[];
  dagNodes: DagNode[];
  agents: DesktopAgentInfo[];
  memories: MemoryRecord[];
  suggestions: ProactiveSuggestion[];
  emergencyStop: EmergencyStopState;
  guardStatus: GuardStatus;
  isModelAActive: boolean;
  isModelBActive: boolean;
  isGuardActive: boolean;
  onNavigate: (view: NavView) => void;
  onStepDag: () => void;
  onDismissSuggestion: (id: string) => void;
  onDispatchGoal: (goal: string) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  cpuSeries,
  memSeries,
  latencySeries,
  dagNodes,
  agents,
  memories,
  suggestions,
  emergencyStop,
  guardStatus,
  isModelAActive,
  isModelBActive,
  isGuardActive,
  onNavigate,
  onStepDag,
  onDismissSuggestion,
  onDispatchGoal,
}) => {
  const [goalInput, setGoalInput] = useState('');

  const completedNodes = dagNodes.filter((n) => n.status === 'COMPLETED').length;
  const activeAgents = agents.filter((a) => a.status === 'ACTIVE').length;
  const activeMemories = memories.filter((m) => m.is_active).length;
  const visibleSuggestions = suggestions.filter((s) => !s.dismissed);

  const latestCpu = cpuSeries[cpuSeries.length - 1] ?? 0;
  const latestMem = memSeries[memSeries.length - 1] ?? 0;
  const latestLatency = latencySeries[latencySeries.length - 1] ?? 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = goalInput.trim();
    if (!trimmed) return;
    onDispatchGoal(trimmed);
    setGoalInput('');
  };

  return (
    <div className="space-y-4 pb-6 animate-fade-in">
      {/* Hero Banner: Neural Core + Proactive Directive Input */}
      <div className="hud-panel relative overflow-hidden p-5">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-indigo-500/10 blur-3xl" />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center">
          <div className="flex shrink-0 items-center justify-center">
            <NeuralCoreOrb stopped={emergencyStop.isStopped} guardStatus={guardStatus} size={136} />
          </div>

          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge
                label={emergencyStop.isStopped ? 'EMERGENCY LATCHED' : 'SYSTEM NOMINAL'}
                tone={emergencyStop.isStopped ? 'rose' : 'emerald'}
                pulse={!emergencyStop.isStopped}
              />
              <StatusBadge label={`BRANCH: ${REPO_META.branch}`} tone="cyan" />
              <StatusBadge label={`COMMIT: ${REPO_META.commit}`} tone="indigo" />
            </div>

            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-white">
                Proactive Desktop Agent Command Deck
              </h1>
              <p className="mt-1 max-w-2xl text-xs text-slate-400">
                Real-time telemetry &amp; orchestration surface mapped to{' '}
                <span className="font-mono text-cyan-300">agent_engine/</span> — strictly isolating
                cognitive planning from physical OS execution controllers.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Sparkles className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cyan-400" />
                <input
                  type="text"
                  value={goalInput}
                  onChange={(e) => setGoalInput(e.target.value)}
                  disabled={emergencyStop.isStopped}
                  placeholder={
                    emergencyStop.isStopped
                      ? 'Emergency stop latched — reset kill switch to dispatch directives'
                      : 'Dispatch a goal to AgentBrain (e.g. "Audit Phase 4 tests and summarize diffs")'
                  }
                  className="w-full rounded-lg border border-hud-border bg-obsidian-950/80 py-2.5 pl-9 pr-3 font-mono text-xs text-slate-100 placeholder-slate-500 outline-none transition focus:border-cyan-400/70 focus:ring-1 focus:ring-cyan-400/30 disabled:opacity-50"
                />
              </div>
              <button
                type="submit"
                disabled={emergencyStop.isStopped}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-cyan-400/50 bg-cyan-500/15 px-4 py-2.5 font-mono text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25 hover:shadow-hud-cyan disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" />
                PLAN GOAL
              </button>
            </form>
          </div>

          {/* Right subsystem readiness stack */}
          <div className="grid shrink-0 grid-cols-3 gap-2 lg:w-52 lg:grid-cols-1">
            <button
              onClick={() => onNavigate('models')}
              className="flex items-center justify-between rounded-lg border border-hud-border bg-obsidian-900/70 px-3 py-2 text-left transition hover:border-indigo-400/50"
            >
              <div>
                <div className="hud-label">Model A</div>
                <div className="font-mono text-xs font-semibold text-slate-100">
                  {isModelAActive ? 'ADVISORY' : 'OFFLINE'}
                </div>
              </div>
              <span
                className={`h-2 w-2 rounded-full ${isModelAActive ? 'bg-indigo-400 shadow-[0_0_8px_#818CF8]' : 'bg-slate-600'}`}
              />
            </button>
            <button
              onClick={() => onNavigate('models')}
              className="flex items-center justify-between rounded-lg border border-hud-border bg-obsidian-900/70 px-3 py-2 text-left transition hover:border-cyan-400/50"
            >
              <div>
                <div className="hud-label">Model B</div>
                <div className="font-mono text-xs font-semibold text-slate-100">
                  {isModelBActive ? `EVIDENCE τ=${MODEL_B_METRICS.threshold.toFixed(2)}` : 'OFFLINE'}
                </div>
              </div>
              <span
                className={`h-2 w-2 rounded-full ${isModelBActive ? 'bg-cyan-400 shadow-[0_0_8px_#22D3EE]' : 'bg-slate-600'}`}
              />
            </button>
            <button
              onClick={() => onNavigate('safety')}
              className="flex items-center justify-between rounded-lg border border-hud-border bg-obsidian-900/70 px-3 py-2 text-left transition hover:border-amber-400/50"
            >
              <div>
                <div className="hud-label">State Guard</div>
                <div className="font-mono text-xs font-semibold text-slate-100">
                  {isGuardActive ? guardStatus : 'BYPASSED'}
                </div>
              </div>
              <span
                className={`h-2 w-2 rounded-full ${
                  !isGuardActive
                    ? 'bg-slate-600'
                    : guardStatus === 'CONSISTENT'
                      ? 'bg-emerald-400'
                      : guardStatus === 'WARNING'
                        ? 'bg-amber-400'
                        : 'bg-rose-400'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* KPI Telemetry Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="hud-panel p-4">
          <div className="flex items-center justify-between">
            <span className="hud-label">CPU Orchestrator</span>
            <Cpu className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="mt-2 flex items-end justify-between gap-2">
            <div>
              <span className="font-display text-2xl font-bold text-white">{latestCpu}%</span>
              <span className="ml-1.5 font-mono text-[10px] text-emerald-400">local torch</span>
            </div>
            <div className="w-24">
              <Sparkline data={cpuSeries} color="#22D3EE" />
            </div>
          </div>
        </div>

        <div className="hud-panel p-4">
          <div className="flex items-center justify-between">
            <span className="hud-label">Cognitive Memory</span>
            <HardDrive className="h-4 w-4 text-indigo-400" />
          </div>
          <div className="mt-2 flex items-end justify-between gap-2">
            <div>
              <span className="font-display text-2xl font-bold text-white">{latestMem}%</span>
              <span className="ml-1.5 font-mono text-[10px] text-indigo-300">{activeMemories} active</span>
            </div>
            <div className="w-24">
              <Sparkline data={memSeries} color="#818CF8" />
            </div>
          </div>
        </div>

        <div className="hud-panel p-4">
          <div className="flex items-center justify-between">
            <span className="hud-label">Model A Latency</span>
            <Activity className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 flex items-end justify-between gap-2">
            <div>
              <span className="font-display text-2xl font-bold text-white">{latestLatency}ms</span>
              <span className="ml-1.5 font-mono text-[10px] text-emerald-400">R@1={MODEL_A_METRICS.recallAt1.toFixed(2)}</span>
            </div>
            <div className="w-24">
              <Sparkline data={latencySeries} color="#34D399" />
            </div>
          </div>
        </div>

        <div className="hud-panel p-4">
          <div className="flex items-center justify-between">
            <span className="hud-label">Execution Progress</span>
            <GitBranch className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 flex items-center justify-between">
            <div>
              <span className="font-display text-2xl font-bold text-white">
                {completedNodes}/{dagNodes.length}
              </span>
              <span className="ml-1.5 font-mono text-[10px] text-slate-400">DAG nodes</span>
            </div>
            <button
              onClick={onStepDag}
              disabled={emergencyStop.isStopped}
              className="inline-flex items-center gap-1 rounded-md border border-amber-400/40 bg-amber-500/10 px-2.5 py-1 font-mono text-[10px] font-semibold text-amber-200 transition hover:bg-amber-500/20 disabled:opacity-40"
            >
              <Play className="h-3 w-3" /> STEP
            </button>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-obsidian-700">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-300"
              style={{ width: `${Math.round((completedNodes / Math.max(dagNodes.length, 1)) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Main 2-column Intelligence Grid */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Proactive Suggestions Feed */}
        <div className="hud-panel flex flex-col p-4 xl:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-cyan-400" />
              <h2 className="font-display text-sm font-semibold text-white">Proactive Agent Suggestions</h2>
              <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
                {visibleSuggestions.length}
              </span>
            </div>
            <span className="hud-label">Advisory Queue</span>
          </div>

          <div className="space-y-2.5">
            {visibleSuggestions.length === 0 ? (
              <div className="rounded-lg border border-dashed border-hud-border p-6 text-center text-xs text-slate-400">
                <CheckCircle2 className="mx-auto mb-2 h-5 w-5 text-emerald-400" />
                All proactive suggestions acknowledged. Agent is monitoring live state drift.
              </div>
            ) : (
              visibleSuggestions.map((s) => (
                <div
                  key={s.id}
                  className="group rounded-lg border border-hud-border/80 bg-obsidian-900/60 p-3.5 transition hover:border-cyan-500/40"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge
                          label={s.impact}
                          tone={s.impact === 'HIGH' ? 'rose' : 'amber'}
                        />
                        <span className="font-mono text-[10px] text-slate-400">{s.sourceModule}</span>
                        <span className="font-mono text-[10px] text-cyan-300">
                          conf {(s.confidence * 100).toFixed(0)}%
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-sm font-semibold text-slate-100">{s.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-400">{s.rationale}</p>
                    </div>
                    <button
                      onClick={() => onDismissSuggestion(s.id)}
                      title="Dismiss"
                      className="rounded p-1 text-slate-500 transition hover:bg-slate-800 hover:text-slate-200"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-hud-border/50 pt-2.5">
                    <code className="rounded bg-obsidian-950 px-2 py-0.5 font-mono text-[10px] text-slate-400">
                      $ {s.commandPrompt}
                    </code>
                    <button
                      onClick={() => onNavigate(s.targetView)}
                      className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-cyan-300 transition hover:text-cyan-200"
                    >
                      {s.actionLabel}
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Desktop Agent Fleet Snapshot + Architecture Highlights */}
        <div className="flex flex-col gap-4 xl:col-span-5">
          <div className="hud-panel p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-white">Desktop Agent Fleet</h2>
              <button
                onClick={() => onNavigate('agents')}
                className="font-mono text-[10px] text-cyan-300 hover:text-cyan-200"
              >
                {activeAgents}/{agents.length} ACTIVE →
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {agents.map((agent) => (
                <button
                  key={agent.id}
                  onClick={() => onNavigate('agents')}
                  className="rounded-lg border border-hud-border/70 bg-obsidian-900/60 p-2.5 text-left transition hover:border-cyan-500/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="truncate font-mono text-[11px] font-semibold text-slate-100">
                      {agent.name.replace('Agent', '')}
                    </span>
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        agent.status === 'STOPPED'
                          ? 'bg-rose-400'
                          : agent.status === 'ACTIVE'
                            ? 'bg-emerald-400 shadow-[0_0_6px_#34D399]'
                            : agent.status === 'GUARDED'
                              ? 'bg-amber-400'
                              : 'bg-slate-500'
                      }`}
                    />
                  </div>
                  <div className="mt-1 truncate text-[10px] text-slate-400">{agent.backend}</div>
                  <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-slate-500">
                    <span>{agent.actionsToday} ops</span>
                    <span className="text-emerald-400">{agent.avgLatencyMs}ms</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="hud-panel p-4">
            <div className="mb-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-emerald-400" />
                <h2 className="font-display text-sm font-semibold text-white">Verification Snapshot</h2>
              </div>
              <button
                onClick={() => onNavigate('safety')}
                className="font-mono text-[10px] text-cyan-300 hover:text-cyan-200"
              >
                AUDIT →
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg border border-hud-border/60 bg-obsidian-900/60 p-2.5">
                <div className="font-display text-lg font-bold text-emerald-400">114/114</div>
                <div className="font-mono text-[9px] uppercase text-slate-400">Integration</div>
              </div>
              <div className="rounded-lg border border-hud-border/60 bg-obsidian-900/60 p-2.5">
                <div className="font-display text-lg font-bold text-cyan-300">98.5%</div>
                <div className="font-mono text-[9px] uppercase text-slate-400">Model B Acc</div>
              </div>
              <div className="rounded-lg border border-hud-border/60 bg-obsidian-900/60 p-2.5">
                <div className="font-display text-lg font-bold text-indigo-300">14/16</div>
                <div className="font-mono text-[9px] uppercase text-slate-400">AC Passed</div>
              </div>
            </div>
            <p className="mt-2.5 text-[11px] leading-relaxed text-slate-400">
              Phase E <span className="font-mono text-slate-200">StateManager</span> and{' '}
              <span className="font-mono text-slate-200">DecisionStateBridge</span> remain frozen.
              Kill-switch hotkey <span className="font-mono text-rose-300">Ctrl+Alt+F12</span> armed.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
