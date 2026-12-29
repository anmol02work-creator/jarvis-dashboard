import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bot,
  Brain,
  Code2,
  Database,
  FolderOpen,
  GitBranch,
  Globe,
  Layers,
  MonitorPlay,
  OctagonX,
  Radio,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  X,
} from 'lucide-react';
import { AbstractNeuralCanvas } from './components/AbstractNeuralCanvas';
import { LiveTaskStage } from './components/LiveTaskStage';
import { RightCommandRail } from './components/RightCommandRail';
import { SystemConditionBar } from './components/SystemConditionBar';
import { REPO_META } from './data/jarvisData';
import { INITIAL_CHAT_HISTORY, TASK_SCENARIOS } from './data/scenarios';
import { useJarvisTelemetry } from './hooks/useJarvisTelemetry';
import {
  AgentVisualState,
  ChatMessage,
  PermissionRequest,
  StageMode,
  SystemTelemetry,
  TaskScenario,
} from './types/cockpit';
import { NavView } from './types/jarvis';
import { AgentsView } from './views/AgentsView';
import { DagBrainView } from './views/DagBrainView';
import { MemoryView } from './views/MemoryView';
import { ModelsGuardView } from './views/ModelsGuardView';
import { SafetyFlagsView } from './views/SafetyFlagsView';

function shortTime(): string {
  return new Date().toTimeString().slice(0, 5);
}

const DRAWER_TABS: Array<{ id: Exclude<NavView, 'overview'>; label: string; icon: React.ReactNode }> = [
  { id: 'dag', label: 'Brain DAG', icon: <GitBranch className="h-3.5 w-3.5" /> },
  { id: 'models', label: 'Models & Guard', icon: <Brain className="h-3.5 w-3.5" /> },
  { id: 'agents', label: 'Agents', icon: <Bot className="h-3.5 w-3.5" /> },
  { id: 'memory', label: 'Memory', icon: <Database className="h-3.5 w-3.5" /> },
  { id: 'safety', label: 'Safety & Flags', icon: <ShieldAlert className="h-3.5 w-3.5" /> },
];

export function App() {
  const jarvis = useJarvisTelemetry();

  // Core sketch-aligned state
  const [stageMode, setStageMode] = useState<StageMode>('ABSTRACT');
  const [activeScenario, setActiveScenario] = useState<TaskScenario | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [pendingPermission, setPendingPermission] = useState<PermissionRequest | null>(null);
  const [visualState, setVisualState] = useState<AgentVisualState>('IDLE');
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_CHAT_HISTORY);
  const [stageInput, setStageInput] = useState('');

  // Slide-over Engineering Inspector (keeps deep JARVIS modules cleanly tucked away)
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<Exclude<NavView, 'overview'>>('dag');

  // Rich GPU / System condition telemetry for the bottom bar
  const [gpuSeries, setGpuSeries] = useState<number[]>([18, 22, 20, 26, 24, 21, 23, 27, 25, 22, 24, 26]);
  const [gpuTemp, setGpuTemp] = useState(52);
  const [cpuTemp, setCpuTemp] = useState(58);
  const [uptimeSec, setUptimeSec] = useState(4942);
  const [netDown, setNetDown] = useState(14.2);

  const stepTimerRef = useRef<number | null>(null);

  const clearStepTimer = () => {
    if (stepTimerRef.current !== null) {
      window.clearTimeout(stepTimerRef.current);
      stepTimerRef.current = null;
    }
  };

  // Ambient live GPU/CPU/Network updates
  useEffect(() => {
    const id = window.setInterval(() => {
      setUptimeSec((s) => s + 2);
      if (jarvis.emergencyStop.isStopped) return;
      const busyBoost = visualState === 'EXECUTING' ? 18 : 0;
      setGpuSeries((prev) => {
        const last = prev[prev.length - 1] ?? 22;
        const next = Math.max(10, Math.min(86, Math.round(last + (Math.random() - 0.5) * 8 + (busyBoost ? 4 : -1))));
        return [...prev.slice(1), next];
      });
      setGpuTemp((t) => Math.max(46, Math.min(74, t + (Math.random() > 0.5 ? 1 : -1) * (Math.random() > 0.7 ? 1 : 0))));
      setCpuTemp((t) => Math.max(50, Math.min(78, t + (Math.random() > 0.5 ? 1 : -1) * (Math.random() > 0.65 ? 1 : 0))));
      setNetDown(Number((8 + Math.random() * 14).toFixed(1)));
    }, 2200);
    return () => window.clearInterval(id);
  }, [jarvis.emergencyStop.isStopped, visualState]);

  // Sync visualState with emergency stop
  useEffect(() => {
    if (jarvis.emergencyStop.isStopped) {
      clearStepTimer();
      setPendingPermission(null);
      setVisualState('STOPPED');
    } else if (visualState === 'STOPPED') {
      setVisualState(activeScenario ? 'EXECUTING' : 'IDLE');
    }
  }, [jarvis.emergencyStop.isStopped, visualState, activeScenario]);

  const appendChat = useCallback((role: ChatMessage['role'], text: string, meta?: string) => {
    setMessages((prev) => [
      ...prev,
      { id: `m-${Date.now()}-${Math.random().toString(16).slice(2, 5)}`, role, text, timestamp: shortTime(), meta },
    ]);
  }, []);

  // Advance scenario step smoothly
  const runStep = useCallback(
    (scenario: TaskScenario, idx: number) => {
      clearStepTimer();
      if (jarvis.emergencyStop.isStopped) return;

      const step = scenario.steps[idx];
      if (!step) {
        setVisualState('COMPLETED');
        jarvis.pushEvent('INFO', 'AgentOrchestrator', 'task.completed', `Completed "${scenario.title}".`);
        appendChat('jarvis', scenario.summary, 'COMPLETED');
        stepTimerRef.current = window.setTimeout(() => {
          setStageMode('ABSTRACT');
          setActiveScenario(null);
          setVisualState('IDLE');
        }, 2600);
        return;
      }

      setStepIndex(idx);
      setStageMode('LIVE_TASK');
      jarvis.pushEvent('INFO', step.agent, 'step.execute', `[${idx + 1}/${scenario.steps.length}] ${step.label}`);

      if (step.permission) {
        setVisualState('AWAITING_PERMISSION');
        setPendingPermission({
          ...step.permission,
          id: `perm-${Date.now()}`,
          taskTitle: scenario.title,
          requestedAt: shortTime(),
        });
        jarvis.pushEvent('GUARD', 'ConsistencyGuard', 'permission.required', `Approval required: ${step.permission.action}`);
        appendChat('system', `Permission required: ${step.permission.action} — awaiting Allow/Deny.`);
        return;
      }

      setVisualState('EXECUTING');
      stepTimerRef.current = window.setTimeout(() => {
        runStep(scenario, idx + 1);
      }, step.durationMs);
    },
    [jarvis, appendChat]
  );

  const launchScenario = useCallback(
    (scenario: TaskScenario) => {
      if (jarvis.emergencyStop.isStopped) {
        appendChat('system', 'Emergency stop is latched. Reset Kill Switch before running tasks.');
        return;
      }
      clearStepTimer();
      setPendingPermission(null);
      setActiveScenario(scenario);
      setStepIndex(0);
      setVisualState('THINKING');
      setStageMode('LIVE_TASK');
      appendChat('user', scenario.prompt);
      jarvis.pushEvent('INFO', 'AgentBrain', 'plan.started', `Planning "${scenario.title}" (${scenario.steps.length} steps).`);
      stepTimerRef.current = window.setTimeout(() => {
        runStep(scenario, 0);
      }, 450);
    },
    [jarvis, appendChat, runStep]
  );

  const handleAllowPermission = useCallback(() => {
    if (!activeScenario || !pendingPermission) return;
    jarvis.pushEvent('INFO', 'UserApproval', 'permission.allow', `ALLOWED: ${pendingPermission.action}`);
    appendChat('system', `Allowed: ${pendingPermission.action}`);
    setPendingPermission(null);
    setVisualState('EXECUTING');
    runStep(activeScenario, stepIndex + 1);
  }, [activeScenario, pendingPermission, jarvis, appendChat, runStep, stepIndex]);

  const handleDenyPermission = useCallback(() => {
    if (!pendingPermission) return;
    clearStepTimer();
    jarvis.pushEvent('WARN', 'UserApproval', 'permission.deny', `DENIED: ${pendingPermission.action} — halting task safely.`);
    appendChat('system', `Denied: ${pendingPermission.action}. Task safely aborted.`);
    setPendingPermission(null);
    setActiveScenario(null);
    setStageMode('ABSTRACT');
    setVisualState('IDLE');
  }, [pendingPermission, jarvis, appendChat]);

  const handleStopTask = useCallback(() => {
    clearStepTimer();
    setPendingPermission(null);
    setActiveScenario(null);
    setStageMode('ABSTRACT');
    setVisualState('IDLE');
    jarvis.pushEvent('WARN', 'AgentOrchestrator', 'task.cancelled', 'Returned to standby Model Abstract mode.');
  }, [jarvis]);

  const handleFreeCommand = useCallback(
    (rawText: string) => {
      const q = rawText.toLowerCase();
      if (q.includes('file') || q.includes('download') || q.includes('organize') || q.includes('folder')) {
        launchScenario(TASK_SCENARIOS[1]);
      } else if (q.includes('test') || q.includes('pytest') || q.includes('terminal') || q.includes('run')) {
        launchScenario(TASK_SCENARIOS[2]);
      } else if (q.includes('github') || q.includes('repo') || q.includes('browser') || q.includes('chrome')) {
        launchScenario(TASK_SCENARIOS[3]);
      } else if (q.includes('config') || q.includes('flag') || q.includes('code') || q.includes('edit')) {
        launchScenario(TASK_SCENARIOS[0]);
      } else {
        // Run custom task mapped cleanly onto terminal execution
        const custom: TaskScenario = {
          id: `custom-${Date.now()}`,
          title: 'Custom Desktop Directive',
          prompt: rawText,
          shortLabel: 'Custom',
          scene: 'terminal',
          summary: `Directive "${rawText}" planned via AgentBrain and executed safely.`,
          steps: [
            {
              id: 'c1',
              label: 'Resolve intent & build execution DAG',
              agent: 'AgentBrain',
              scene: 'terminal',
              cursorX: 38,
              cursorY: 36,
              durationMs: 1400,
              terminalLines: [`PS C:\\JARVIS> # Goal: ${rawText}`, 'Model A retrieval: wf_042 (score=0.94)'],
            },
            {
              id: 'c2',
              label: 'Request permission to execute directive',
              agent: 'ConsistencyGuard',
              scene: 'terminal',
              cursorX: 52,
              cursorY: 50,
              durationMs: 1000,
              terminalLines: [`PS C:\\JARVIS> # Goal: ${rawText}`, '[AWAITING USER APPROVAL]'],
              permission: {
                action: `Execute directive: ${rawText}`,
                agent: 'AgentOrchestrator',
                target: 'local sandbox / supervised execution',
                risk: 'LOW',
                rationale: 'Supervised mode requires explicit approval before side-effecting steps.',
              },
            },
            {
              id: 'c3',
              label: 'Complete task & persist checkpoint',
              agent: 'DesktopAgent',
              scene: 'terminal',
              cursorX: 62,
              cursorY: 62,
              hotkey: 'Enter',
              durationMs: 1800,
              terminalLines: [`PS C:\\JARVIS> # Goal: ${rawText}`, 'StateGuard: CONSISTENT', 'Done ✓ — checkpoint saved.'],
            },
          ],
        };
        launchScenario(custom);
      }
    },
    [launchScenario]
  );

  const handleStageSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const t = stageInput.trim();
    if (!t) return;
    handleFreeCommand(t);
    setStageInput('');
  };

  useEffect(() => () => clearStepTimer(), []);

  // Build bottom System Condition Telemetry
  const latestCpu = jarvis.cpuSeries[jarvis.cpuSeries.length - 1] ?? 26;
  const latestRam = jarvis.memSeries[jarvis.memSeries.length - 1] ?? 47;
  const latestGpu = gpuSeries[gpuSeries.length - 1] ?? 22;
  const latestLat = jarvis.latencySeries[jarvis.latencySeries.length - 1] ?? 16;

  const hh = String(Math.floor(uptimeSec / 3600)).padStart(2, '0');
  const mm = String(Math.floor((uptimeSec % 3600) / 60)).padStart(2, '0');

  const systemTelemetry: SystemTelemetry = {
    health: jarvis.emergencyStop.isStopped
      ? 'HALTED'
      : latestCpu > 75 || latestGpu > 80
        ? 'ELEVATED'
        : 'OPTIMAL',
    uptime: `${hh}h ${mm}m`,
    cpuPct: latestCpu,
    cpuTempC: cpuTemp,
    cpuCores: '12 Cores · 3.8 GHz',
    cpuSeries: jarvis.cpuSeries,
    ramPct: latestRam,
    ramUsedGb: Number(((latestRam / 100) * 16).toFixed(1)),
    ramTotalGb: 16,
    ramSeries: jarvis.memSeries,
    gpuPct: latestGpu,
    gpuTempC: gpuTemp,
    vramUsedGb: Number(((latestGpu / 100) * 8).toFixed(1)),
    vramTotalGb: 8,
    gpuSeries,
    diskPct: 61,
    diskReadMb: 42,
    diskWriteMb: 18,
    netDownMbps: netDown,
    netUpMbps: 3.4,
    batteryPct: 94,
    processes: 148,
    latencyMs: latestLat,
  };

  const stateBadge =
    visualState === 'STOPPED'
      ? { label: 'HALTED', cls: 'border-rose-500/50 bg-rose-500/15 text-rose-300' }
      : visualState === 'AWAITING_PERMISSION'
        ? { label: 'AWAITING APPROVAL', cls: 'border-amber-400/50 bg-amber-500/15 text-amber-200' }
        : visualState === 'EXECUTING' || visualState === 'THINKING'
          ? { label: 'LIVE TASK', cls: 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200' }
          : visualState === 'COMPLETED'
            ? { label: 'COMPLETE', cls: 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200' }
            : { label: 'STANDBY', cls: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300' };

  return (
    <div className="relative flex min-h-screen lg:h-screen w-screen flex-col overflow-x-hidden lg:overflow-hidden bg-[#03060C] text-slate-100">
      {/* Ambient subtle radial backdrops */}
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_30%_25%,rgba(34,211,238,0.08),transparent_55%),radial-gradient(ellipse_at_80%_75%,rgba(129,140,248,0.06),transparent_50%)]" />

      {/* Emergency Stop Latch Banner */}
      {jarvis.emergencyStop.isStopped && (
        <div className="relative z-30 flex shrink-0 items-center justify-between gap-3 border-b border-rose-500/60 bg-rose-950/90 px-4 py-1.5 font-mono text-xs text-rose-100">
          <div className="flex items-center gap-2">
            <OctagonX className="h-4 w-4 animate-pulse text-rose-400" />
            <span className="font-bold">EMERGENCY STOP LATCHED</span>
            <span className="hidden sm:inline text-rose-300/90">— {jarvis.emergencyStop.reason}</span>
          </div>
          <button
            onClick={jarvis.resetEmergencyStop}
            className="inline-flex items-center gap-1 rounded-md border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-200 hover:bg-emerald-500/30"
          >
            <ShieldCheck className="h-3 w-3" /> RESET
          </button>
        </div>
      )}

      {/* Sleek Minimal Top Bar */}
      <header className="relative z-20 flex h-12 shrink-0 items-center justify-between gap-2 border-b border-hud-border/75 bg-[#060B15]/85 px-3 sm:px-4 backdrop-blur-xl">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-cyan-400/50 bg-cyan-500/15 shadow-hud-cyan">
            <span className="font-display text-xs font-bold text-cyan-300">J</span>
          </div>
          <span className="font-display text-sm font-bold tracking-[0.12em] text-white">
            J.A.R.V.I.S.
          </span>
          <span className={`hidden sm:inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[9.5px] font-semibold ${stateBadge.cls}`}>
            <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
            {stateBadge.label}
          </span>
          <span className="hidden xl:inline font-mono text-[10px] text-slate-500">
            {REPO_META.branch} · {REPO_META.commit}
          </span>
        </div>

        {/* Center Stage Toggle (Abstract Orb <-> Live Task Screen) */}
        <div className="hidden md:flex items-center rounded-full border border-hud-border/80 bg-obsidian-950/90 p-0.5 font-mono text-[10px]">
          <button
            onClick={() => setStageMode('ABSTRACT')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 transition-all duration-300 ${
              stageMode === 'ABSTRACT'
                ? 'bg-cyan-500/20 text-cyan-200 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="h-3 w-3" /> Model Abstract
          </button>
          <button
            onClick={() => {
              if (!activeScenario) launchScenario(TASK_SCENARIOS[0]);
              else setStageMode('LIVE_TASK');
            }}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 transition-all duration-300 ${
              stageMode === 'LIVE_TASK'
                ? 'bg-cyan-500/20 text-cyan-200 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <MonitorPlay className="h-3 w-3" /> Live Screen
          </button>
        </div>

        {/* Right Compact Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            onClick={() => setDrawerOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-hud-border bg-obsidian-900/80 px-2.5 py-1.5 font-mono text-[10px] font-medium text-slate-300 transition hover:border-cyan-400/50 hover:text-white"
            title="Open Agent Brain DAG, Model A/B, Memory & Feature Flags"
          >
            <Layers className="h-3.5 w-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Modules</span>
          </button>

          <button
            onClick={() =>
              jarvis.connectionMode === 'LIVE_CONNECTED'
                ? jarvis.disconnectLiveBridge()
                : jarvis.connectLiveBridge()
            }
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[10px] font-semibold transition ${
              jarvis.connectionMode === 'LIVE_CONNECTED'
                ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                : 'border-indigo-400/40 bg-indigo-500/10 text-indigo-200 hover:bg-indigo-500/20'
            }`}
          >
            <Radio className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">
              {jarvis.connectionMode === 'LIVE_CONNECTED' ? 'LIVE' : 'SIM'}
            </span>
          </button>

          <button
            onClick={() =>
              jarvis.emergencyStop.isStopped
                ? jarvis.resetEmergencyStop()
                : jarvis.triggerEmergencyStop('Top-bar kill switch engaged')
            }
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-mono text-[10px] font-bold transition ${
              jarvis.emergencyStop.isStopped
                ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                : 'border-rose-500/55 bg-rose-500/15 text-rose-200 hover:bg-rose-500/30'
            }`}
          >
            <OctagonX className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">
              {jarvis.emergencyStop.isStopped ? 'RESET' : 'KILL'}
            </span>
          </button>
        </div>
      </header>

      {/* =================================================================
          EXACT WIREFRAME COCKPIT LAYOUT
          Upper row: [ Main Model Abstract / Live Task Screen (72%) ] [ Logs | Chat | Permissions (28%) ]
          Bottom row: [ System Condition | RAM | CPU | GPU | Others (100%) ]
      ================================================================== */}
      <div className="relative z-10 flex min-h-0 flex-1 flex-col gap-2.5 p-2.5 sm:p-3">
        {/* Upper Main Grid */}
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-2.5 lg:grid-cols-12">
          {/* LEFT MAIN STAGE (Model Abstract <-> On-Screen Live Task) */}
          <section className="relative min-h-[380px] sm:min-h-[430px] lg:min-h-0 lg:col-span-8 xl:col-span-9">
            {stageMode === 'LIVE_TASK' && activeScenario ? (
              <div key="live-stage" className="h-full w-full stage-enter">
                <LiveTaskStage
                  scenario={activeScenario}
                  stepIndex={stepIndex}
                  awaitingPermission={Boolean(pendingPermission)}
                  onStopTask={handleStopTask}
                />
              </div>
            ) : (
              <div
                key="abstract-stage"
                className="hud-panel relative flex h-full w-full flex-col items-center justify-between overflow-hidden p-4 sm:p-6 stage-enter hud-grid"
              >
                {/* Top subtle status tags inside stage */}
                <div className="relative z-10 flex w-full items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono text-[10px] text-slate-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_#22D3EE]" />
                    <span className="uppercase tracking-[0.16em]">Main Model Abstract</span>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-[10px]">
                    <span className="rounded-full border border-indigo-400/30 bg-indigo-500/10 px-2 py-0.5 text-indigo-300">
                      Model A {jarvis.isModelAActive ? 'ON' : 'OFF'}
                    </span>
                    <span className="rounded-full border border-cyan-400/30 bg-cyan-500/10 px-2 py-0.5 text-cyan-300">
                      Guard {jarvis.isGuardActive ? 'ARMED' : 'OFF'}
                    </span>
                  </div>
                </div>

                {/* CENTER 60FPS VOLUMETRIC PARTICLE & GYRO CORE ORB */}
                <div className="relative flex w-full flex-1 items-center justify-center min-h-[210px]">
                  <div className="relative h-[240px] w-[240px] sm:h-[310px] sm:w-[310px] lg:h-[340px] lg:w-[340px] xl:h-[390px] xl:w-[390px]">
                    <AbstractNeuralCanvas state={visualState} cpuPct={latestCpu} />
                    {/* Subtle center HUD label */}
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="font-display text-sm sm:text-base font-bold tracking-[0.28em] text-white/95 drop-shadow-[0_0_12px_rgba(34,211,238,0.5)]">
                        {visualState === 'STOPPED' ? 'HALTED' : 'JARVIS'}
                      </span>
                      <span className="mt-1 font-mono text-[9px] tracking-[0.2em] text-cyan-200/80 uppercase">
                        {visualState === 'IDLE' ? 'Listening · Ready' : visualState.replace('_', ' ')}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bottom Command Bar + Quick Live Task Demos */}
                <div className="relative z-10 w-full max-w-2xl space-y-2.5">
                  <form onSubmit={handleStageSubmit} className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Sparkles className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cyan-400" />
                      <input
                        value={stageInput}
                        onChange={(e) => setStageInput(e.target.value)}
                        disabled={jarvis.emergencyStop.isStopped}
                        placeholder="Ask JARVIS to perform a desktop task (watch live on screen)..."
                        className="w-full rounded-xl border border-hud-border/90 bg-obsidian-950/90 py-2.5 pl-10 pr-4 font-mono text-xs text-slate-100 placeholder-slate-500 outline-none transition focus:border-cyan-400/70 focus:shadow-hud-cyan disabled:opacity-50"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={jarvis.emergencyStop.isStopped}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-cyan-400/50 bg-cyan-500/20 px-4 py-2.5 font-mono text-xs font-semibold text-cyan-100 transition hover:bg-cyan-500/30 hover:shadow-hud-cyan disabled:opacity-40"
                    >
                      <Send className="h-3.5 w-3.5" /> RUN
                    </button>
                  </form>

                  {/* One-click Live On-Screen Task Triggers */}
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    <span className="mr-1 font-mono text-[9.5px] uppercase tracking-wider text-slate-500">
                      Demo Live Task:
                    </span>
                    {TASK_SCENARIOS.map((sc) => (
                      <button
                        key={sc.id}
                        onClick={() => launchScenario(sc)}
                        disabled={jarvis.emergencyStop.isStopped}
                        className="inline-flex items-center gap-1.5 rounded-full border border-hud-border/80 bg-obsidian-900/75 px-3 py-1 font-mono text-[10.5px] text-slate-300 transition hover:border-cyan-400/55 hover:bg-cyan-500/10 hover:text-cyan-200 disabled:opacity-40"
                      >
                        {sc.scene === 'editor' && <Code2 className="h-3 w-3 text-indigo-400" />}
                        {sc.scene === 'explorer' && <FolderOpen className="h-3 w-3 text-amber-400" />}
                        {sc.scene === 'terminal' && <Terminal className="h-3 w-3 text-cyan-400" />}
                        {sc.scene === 'browser' && <Globe className="h-3 w-3 text-emerald-400" />}
                        {sc.shortLabel}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* RIGHT COMMAND RAIL: Logs | Chat History | Permissions (Allow/Deny) */}
          <div className="min-h-[420px] lg:min-h-0 lg:col-span-4 xl:col-span-3">
            <RightCommandRail
              events={jarvis.events}
              onClearEvents={jarvis.clearEvents}
              messages={messages}
              onSendMessage={handleFreeCommand}
              pendingPermission={pendingPermission}
              onAllowPermission={handleAllowPermission}
              onDenyPermission={handleDenyPermission}
              stopped={jarvis.emergencyStop.isStopped}
            />
          </div>
        </div>

        {/* BOTTOM FULL-WIDTH SYSTEM CONDITION BAR (RAM | CPU | GPU | Others) */}
        <SystemConditionBar telemetry={systemTelemetry} />
      </div>

      {/* =================================================================
          SLIDE-OVER ENGINEERING DRAWER (Preserves full JARVIS modules)
      ================================================================== */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm transition-opacity"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="flex h-full w-full max-w-5xl flex-col border-l border-cyan-500/30 bg-[#050A14] shadow-2xl stage-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-hud-border bg-obsidian-900/95 px-4 py-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {DRAWER_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setDrawerTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-[11px] font-medium transition ${
                      drawerTab === tab.id
                        ? 'border-cyan-400/55 bg-cyan-500/15 text-cyan-200'
                        : 'border-hud-border/70 bg-obsidian-950/60 text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {tab.icon}
                    {tab.label}
                  </button>
                ))}
              </div>
              <button
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg border border-hud-border p-1.5 text-slate-400 transition hover:border-slate-500 hover:text-white"
                aria-label="Close modules drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 hud-grid">
              {drawerTab === 'dag' && (
                <DagBrainView
                  nodes={jarvis.dagNodes}
                  stopped={jarvis.emergencyStop.isStopped}
                  onStep={jarvis.stepDagSimulation}
                  onReset={jarvis.resetDagSimulation}
                />
              )}
              {drawerTab === 'models' && (
                <ModelsGuardView
                  flags={jarvis.flags}
                  changedResources={jarvis.changedResources}
                  onAddResource={jarvis.addChangedResource}
                  onRemoveResource={jarvis.removeChangedResource}
                />
              )}
              {drawerTab === 'agents' && (
                <AgentsView
                  agents={jarvis.agents}
                  onToggleSafeMode={jarvis.toggleAgentSafeMode}
                />
              )}
              {drawerTab === 'memory' && (
                <MemoryView
                  memories={jarvis.memories}
                  onToggleActive={jarvis.toggleMemoryActive}
                  onAddMemory={jarvis.addMemory}
                />
              )}
              {drawerTab === 'safety' && (
                <SafetyFlagsView
                  flags={jarvis.flags}
                  onToggleFlag={jarvis.toggleFlag}
                  onResetFlags={jarvis.resetFlags}
                  isModelAActive={jarvis.isModelAActive}
                  isModelBActive={jarvis.isModelBActive}
                  isGuardActive={jarvis.isGuardActive}
                  emergencyStop={jarvis.emergencyStop}
                  onTriggerStop={jarvis.triggerEmergencyStop}
                  onResetStop={jarvis.resetEmergencyStop}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
