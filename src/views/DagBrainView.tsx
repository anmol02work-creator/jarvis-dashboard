import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  GitBranch,
  Lock,
  Play,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { DagNode } from '../types/jarvis';

interface DagBrainViewProps {
  nodes: DagNode[];
  stopped: boolean;
  onStep: () => void;
  onReset: () => void;
}

const STATUS_STYLE: Record<
  DagNode['status'],
  { border: string; bg: string; badge: 'cyan' | 'emerald' | 'amber' | 'rose' | 'indigo' | 'slate'; edge: string }
> = {
  COMPLETED: {
    border: 'border-emerald-500/50',
    bg: 'bg-emerald-500/10',
    badge: 'emerald',
    edge: '#34D399',
  },
  RUNNING: {
    border: 'border-cyan-400 shadow-hud-cyan',
    bg: 'bg-cyan-500/15',
    badge: 'cyan',
    edge: '#22D3EE',
  },
  READY: {
    border: 'border-amber-400/60',
    bg: 'bg-amber-500/10',
    badge: 'amber',
    edge: '#F59E0B',
  },
  PENDING: {
    border: 'border-hud-border',
    bg: 'bg-obsidian-900/75',
    badge: 'slate',
    edge: '#334155',
  },
  RETRYING: {
    border: 'border-rose-400/70',
    bg: 'bg-rose-500/15',
    badge: 'rose',
    edge: '#F43F5E',
  },
  FAILED: {
    border: 'border-rose-500',
    bg: 'bg-rose-500/20',
    badge: 'rose',
    edge: '#F43F5E',
  },
  SKIPPED: {
    border: 'border-slate-600',
    bg: 'bg-slate-800/40',
    badge: 'slate',
    edge: '#475569',
  },
};

export const DagBrainView: React.FC<DagBrainViewProps> = ({
  nodes,
  stopped,
  onStep,
  onReset,
}) => {
  const [selectedId, setSelectedId] = useState<string>(nodes[5]?.id ?? nodes[0]?.id ?? '');

  // Fixed tactical coordinates for clean L0 → L4 parallel SVG layout
  const nodePositions = useMemo(() => {
    const map: Record<string, { x: number; y: number }> = {
      n0_ingest: { x: 40, y: 155 },
      n1_model_a: { x: 240, y: 70 },
      n1_intent: { x: 240, y: 235 },
      n2_snapshot: { x: 455, y: 100 },
      n2_fs_prep: { x: 455, y: 235 },
      n3_model_b: { x: 675, y: 165 },
      n4_browser: { x: 895, y: 80 },
      n4_desktop: { x: 895, y: 245 },
    };
    return map;
  }, []);

  const nodeW = 166;
  const nodeH = 74;
  const selectedNode = nodes.find((n) => n.id === selectedId) ?? nodes[0];
  const levels = [0, 1, 2, 3, 4];

  const totalEstimatedMs = nodes.reduce((acc, n) => acc + n.estimatedMs, 0);
  const completedCount = nodes.filter((n) => n.status === 'COMPLETED').length;

  return (
    <div className="space-y-4 pb-6 animate-fade-in">
      {/* Header Toolbar */}
      <div className="hud-panel flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <div className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-cyan-400" />
            <h1 className="font-display text-lg font-bold text-white">
              Agent Brain — Parallel Execution DAG
            </h1>
            <StatusBadge label="3-COLOR DFS: 0 CYCLES" tone="emerald" />
            <StatusBadge label="PHASE E FROZEN" tone="indigo" />
          </div>
          <p className="mt-1 font-mono text-[11px] text-slate-400">
            ProcessingContext → Validator → Intent/Tool Resolver → GraphBuilder → Kahn Topo Sort → StateManager
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-hud-border bg-obsidian-900 px-3 py-1.5 font-mono text-[11px] text-slate-300 transition hover:border-slate-500 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" /> RESET
          </button>
          <button
            onClick={onStep}
            disabled={stopped}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/50 bg-cyan-500/15 px-3.5 py-1.5 font-mono text-[11px] font-semibold text-cyan-200 transition hover:bg-cyan-500/25 hover:shadow-hud-cyan disabled:opacity-40"
          >
            <Play className="h-3.5 w-3.5" /> STEP EXECUTION
          </button>
        </div>
      </div>

      {/* Interactive DAG Canvas */}
      <div className="hud-panel overflow-x-auto p-4">
        <div className="min-w-[1080px]">
          {/* Topological level headers */}
          <div className="relative mb-2 h-6">
            {levels.map((lvl) => {
              const x = 40 + lvl * 214;
              return (
                <div
                  key={lvl}
                  className="absolute top-0 flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-slate-500"
                  style={{ left: x }}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-500/60" />
                  Level L{lvl}
                </div>
              );
            })}
          </div>

          <div className="relative h-[350px] rounded-xl border border-hud-border/60 bg-obsidian-950/70 hud-grid">
            {/* SVG Edges */}
            <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 1100 350">
              <defs>
                <marker id="arrow-cyan" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                  <path d="M0,1 L7,4 L0,7 Z" fill="#22D3EE" />
                </marker>
                <marker id="arrow-emerald" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                  <path d="M0,1 L7,4 L0,7 Z" fill="#34D399" />
                </marker>
                <marker id="arrow-slate" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                  <path d="M0,1 L7,4 L0,7 Z" fill="#475569" />
                </marker>
                <marker id="arrow-amber" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                  <path d="M0,1 L7,4 L0,7 Z" fill="#F59E0B" />
                </marker>
              </defs>

              {nodes.flatMap((node) =>
                node.dependsOn.map((depId) => {
                  const from = nodePositions[depId];
                  const to = nodePositions[node.id];
                  if (!from || !to) return null;
                  const x1 = from.x + nodeW;
                  const y1 = from.y + nodeH / 2;
                  const x2 = to.x;
                  const y2 = to.y + nodeH / 2;
                  const cpx = (x1 + x2) / 2;
                  const depNode = nodes.find((n) => n.id === depId);
                  const isActive = node.status === 'RUNNING';
                  const isDone = node.status === 'COMPLETED' && depNode?.status === 'COMPLETED';
                  const isWarn = node.guardStatus === 'WARNING';

                  const stroke = isDone ? '#34D399' : isActive ? '#22D3EE' : isWarn ? '#F59E0B' : '#334155';
                  const marker = isDone
                    ? 'url(#arrow-emerald)'
                    : isActive
                      ? 'url(#arrow-cyan)'
                      : isWarn
                        ? 'url(#arrow-amber)'
                        : 'url(#arrow-slate)';

                  return (
                    <path
                      key={`${depId}->${node.id}`}
                      d={`M ${x1} ${y1} C ${cpx} ${y1}, ${cpx} ${y2}, ${x2 - 2} ${y2}`}
                      fill="none"
                      stroke={stroke}
                      strokeWidth={isActive ? 2.2 : 1.6}
                      strokeOpacity={isDone || isActive ? 0.9 : 0.6}
                      className={isActive ? 'dag-edge-active' : ''}
                      markerEnd={marker}
                    />
                  );
                })
              )}
            </svg>

            {/* Interactive Node Cards */}
            {nodes.map((node) => {
              const pos = nodePositions[node.id];
              if (!pos) return null;
              const style = STATUS_STYLE[node.status];
              const isSelected = node.id === selectedNode?.id;
              return (
                <button
                  key={node.id}
                  onClick={() => setSelectedId(node.id)}
                  style={{ left: pos.x, top: pos.y, width: nodeW, height: nodeH }}
                  className={`absolute flex flex-col justify-between rounded-lg border p-2.5 text-left backdrop-blur-md transition-all ${style.border} ${style.bg} ${
                    isSelected ? 'ring-2 ring-cyan-300/70 scale-[1.03]' : 'hover:scale-[1.02]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate font-mono text-[9px] uppercase tracking-wider text-slate-400">
                      {node.dependencyType}
                    </span>
                    <StatusBadge label={node.status} tone={style.badge} pulse={node.status === 'RUNNING'} />
                  </div>
                  <div className="truncate font-display text-xs font-semibold text-white">
                    {node.label}
                  </div>
                  <div className="flex items-center justify-between font-mono text-[9px] text-slate-400">
                    <span className="truncate">{node.tool}</span>
                    <span>{node.actualMs ?? node.estimatedMs}ms</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Node Inspector + Graph Summary */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {selectedNode && (
          <div className="hud-panel p-4 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hud-border/60 pb-3">
              <div>
                <span className="hud-label">Selected Execution Node</span>
                <h2 className="mt-0.5 font-display text-base font-bold text-white">
                  {selectedNode.label}{' '}
                  <span className="font-mono text-xs font-normal text-cyan-300">
                    ({selectedNode.id})
                  </span>
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge label={selectedNode.status} tone={STATUS_STYLE[selectedNode.status].badge} />
                <StatusBadge
                  label={`GUARD: ${selectedNode.guardStatus}`}
                  tone={selectedNode.guardStatus === 'CONSISTENT' ? 'emerald' : 'amber'}
                />
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-slate-300">{selectedNode.description}</p>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border border-hud-border/60 bg-obsidian-900/70 p-2.5">
                <div className="hud-label">Intent</div>
                <div className="mt-1 truncate font-mono text-xs text-slate-100">{selectedNode.intent}</div>
              </div>
              <div className="rounded-lg border border-hud-border/60 bg-obsidian-900/70 p-2.5">
                <div className="hud-label">Tool Resolver</div>
                <div className="mt-1 truncate font-mono text-xs text-cyan-300">{selectedNode.tool}</div>
              </div>
              <div className="rounded-lg border border-hud-border/60 bg-obsidian-900/70 p-2.5">
                <div className="hud-label">Agent Owner</div>
                <div className="mt-1 truncate font-mono text-xs text-indigo-300">{selectedNode.agent}</div>
              </div>
              <div className="rounded-lg border border-hud-border/60 bg-obsidian-900/70 p-2.5">
                <div className="hud-label">Duration</div>
                <div className="mt-1 font-mono text-xs text-emerald-300">
                  {selectedNode.actualMs ? `${selectedNode.actualMs}ms actual` : `~${selectedNode.estimatedMs}ms est`}
                </div>
              </div>
            </div>

            {selectedNode.recoveryHint && (
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <div>
                  <span className="font-semibold">Guard Recovery Hint: </span>
                  {selectedNode.recoveryHint}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="hud-panel space-y-3 p-4 lg:col-span-4">
          <h3 className="font-display text-sm font-semibold text-white">Graph Integrity Metrics</h3>
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between rounded-lg bg-obsidian-900/70 px-3 py-2">
              <span className="flex items-center gap-2 text-slate-400">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> Nodes Completed
              </span>
              <span className="font-mono font-semibold text-white">
                {completedCount} / {nodes.length}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-obsidian-900/70 px-3 py-2">
              <span className="flex items-center gap-2 text-slate-400">
                <Clock className="h-3.5 w-3.5 text-cyan-400" /> Est. Pipeline Time
              </span>
              <span className="font-mono font-semibold text-white">{totalEstimatedMs} ms</span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-obsidian-900/70 px-3 py-2">
              <span className="flex items-center gap-2 text-slate-400">
                <Lock className="h-3.5 w-3.5 text-indigo-400" /> State Boundary
              </span>
              <span className="font-mono text-[11px] font-semibold text-indigo-300">Cognitive Only</span>
            </div>
          </div>
          <p className="rounded-lg border border-dashed border-hud-border p-2.5 text-[11px] leading-relaxed text-slate-400">
            Integration note: <span className="font-mono text-slate-200">WorkflowStateIntegrationService</span> is currently verified separately and can be wired between <span className="font-mono text-slate-200">Planner</span> and <span className="font-mono text-slate-200">ActionDispatcher</span>.
          </p>
        </div>
      </div>
    </div>
  );
};
