import React from 'react';
import {
  Bot,
  FolderKanban,
  Globe,
  Keyboard,
  Monitor,
  MousePointerClick,
  ScanEye,
  ShieldCheck,
} from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { DesktopAgentInfo } from '../types/jarvis';

interface AgentsViewProps {
  agents: DesktopAgentInfo[];
  onToggleSafeMode: (id: string) => void;
}

const ICON_MAP: Record<string, React.ReactNode> = {
  browser: <Globe className="h-4 w-4 text-cyan-400" />,
  desktop: <Monitor className="h-4 w-4 text-emerald-400" />,
  filesystem: <FolderKanban className="h-4 w-4 text-indigo-400" />,
  keyboard: <Keyboard className="h-4 w-4 text-amber-400" />,
  mouse: <MousePointerClick className="h-4 w-4 text-pink-400" />,
  screen: <ScanEye className="h-4 w-4 text-cyan-300" />,
};

export const AgentsView: React.FC<AgentsViewProps> = ({ agents, onToggleSafeMode }) => {
  const totalOps = agents.reduce((acc, a) => acc + a.actionsToday, 0);
  const activeCount = agents.filter((a) => a.status === 'ACTIVE').length;

  return (
    <div className="space-y-4 pb-6 animate-fade-in">
      <div className="hud-panel flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <div className="flex items-center gap-2">
            <Bot className="h-4 w-4 text-emerald-400" />
            <h1 className="font-display text-lg font-bold text-white">
              Desktop Automation Agent Fleet
            </h1>
            <StatusBadge label={`${activeCount}/${agents.length} ACTIVE`} tone="emerald" />
          </div>
          <p className="mt-1 font-mono text-[11px] text-slate-400">
            agent_engine/automation/agents/* · Strictly isolated behind ActionDispatcher &amp; emergency_stop.check()
          </p>
        </div>
        <div className="flex items-center gap-3 font-mono text-xs">
          <div className="rounded-lg border border-hud-border bg-obsidian-900/70 px-3 py-1.5">
            <span className="text-slate-400">Total Ops Today: </span>
            <span className="font-bold text-cyan-300">{totalOps}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {agents.map((agent) => {
          const tone =
            agent.status === 'ACTIVE'
              ? 'emerald'
              : agent.status === 'STOPPED'
                ? 'rose'
                : agent.status === 'GUARDED'
                  ? 'amber'
                  : 'slate';
          return (
            <div key={agent.id} className="hud-panel-interactive flex flex-col justify-between p-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-hud-border bg-obsidian-900">
                      {ICON_MAP[agent.id] ?? <Bot className="h-4 w-4 text-cyan-400" />}
                    </div>
                    <div>
                      <h2 className="font-display text-sm font-bold text-white">{agent.name}</h2>
                      <p className="font-mono text-[10px] text-slate-400">{agent.backend}</p>
                    </div>
                  </div>
                  <StatusBadge label={agent.status} tone={tone} pulse={agent.status === 'ACTIVE'} />
                </div>

                <div className="mt-3 rounded-lg border border-hud-border/60 bg-obsidian-950/70 px-2.5 py-2 font-mono text-[10px] text-slate-300">
                  <div className="truncate text-cyan-300">{agent.lastAction}</div>
                  <div className="mt-0.5 text-slate-500">
                    {agent.modulePath} · {agent.lastTimestamp}
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 text-center font-mono">
                  <div className="rounded bg-obsidian-900/70 py-1.5">
                    <div className="text-xs font-bold text-white">{agent.actionsToday}</div>
                    <div className="text-[9px] text-slate-500">OPS</div>
                  </div>
                  <div className="rounded bg-obsidian-900/70 py-1.5">
                    <div className="text-xs font-bold text-cyan-300">{agent.avgLatencyMs}ms</div>
                    <div className="text-[9px] text-slate-500">AVG LAT</div>
                  </div>
                  <div className="rounded bg-obsidian-900/70 py-1.5">
                    <div className="text-xs font-bold text-emerald-400">{agent.successRate}%</div>
                    <div className="text-[9px] text-slate-500">SUCCESS</div>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {agent.capabilities.map((cap) => (
                    <span
                      key={cap}
                      className="rounded border border-hud-border/80 bg-obsidian-900/60 px-2 py-0.5 font-mono text-[9px] text-slate-300"
                    >
                      {cap}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-hud-border/60 pt-3">
                <span className="flex items-center gap-1.5 font-mono text-[10px] text-slate-400">
                  <ShieldCheck className={`h-3.5 w-3.5 ${agent.safeMode ? 'text-emerald-400' : 'text-amber-400'}`} />
                  {agent.safeMode ? 'Dry-Run / Guarded' : 'Live Read-Only'}
                </span>
                <button
                  onClick={() => onToggleSafeMode(agent.id)}
                  className={`relative h-5 w-9 rounded-full border transition ${
                    agent.safeMode
                      ? 'border-emerald-400/60 bg-emerald-500/25'
                      : 'border-slate-600 bg-obsidian-950'
                  }`}
                  aria-label={`Toggle safe mode for ${agent.name}`}
                >
                  <span
                    className={`block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
                      agent.safeMode ? 'translate-x-4' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
