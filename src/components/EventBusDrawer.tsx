import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Copy,
  Pause,
  Play,
  Terminal,
  Trash2,
} from 'lucide-react';
import { BusEvent, EventSeverity } from '../types/jarvis';

interface EventBusDrawerProps {
  events: BusEvent[];
  paused: boolean;
  onTogglePause: () => void;
  onClear: () => void;
}

const SEV_COLOR: Record<EventSeverity, string> = {
  INFO: 'text-cyan-300 bg-cyan-500/10 border-cyan-500/30',
  WARN: 'text-amber-300 bg-amber-500/10 border-amber-500/30',
  GUARD: 'text-indigo-300 bg-indigo-500/10 border-indigo-500/30',
  CRITICAL: 'text-rose-300 bg-rose-500/15 border-rose-500/40',
};

export const EventBusDrawer: React.FC<EventBusDrawerProps> = ({
  events,
  paused,
  onTogglePause,
  onClear,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [filter, setFilter] = useState<'ALL' | EventSeverity>('ALL');

  const visible = events.filter((e) => filter === 'ALL' || e.severity === filter);
  const latest = visible[0];

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(visible.slice(0, 25), null, 2));
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div
      className={`border-t border-hud-border bg-obsidian-950/95 backdrop-blur-md transition-all duration-200 ${
        expanded ? 'h-56' : 'h-10'
      } flex flex-col shrink-0`}
    >
      {/* Compact Header Ticker */}
      <div className="flex h-10 shrink-0 items-center justify-between gap-2 px-4">
        <button
          onClick={() => setExpanded((v) => !v)}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
        >
          <Terminal className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
          <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-slate-400">
            EVENT BUS
          </span>
          {latest ? (
            <div className="flex min-w-0 items-center gap-2 font-mono text-[11px]">
              <span className={`rounded border px-1.5 py-0.2 text-[9px] font-bold ${SEV_COLOR[latest.severity]}`}>
                {latest.severity}
              </span>
              <span className="text-slate-500">{latest.timestamp}</span>
              <span className="hidden text-cyan-300 sm:inline">{latest.source}</span>
              <span className="truncate text-slate-300">{latest.message}</span>
            </div>
          ) : (
            <span className="font-mono text-[11px] text-slate-500">No events logged</span>
          )}
        </button>

        <div className="flex shrink-0 items-center gap-1.5">
          {expanded && (
            <>
              {(['ALL', 'INFO', 'GUARD', 'WARN', 'CRITICAL'] as const).map((sev) => (
                <button
                  key={sev}
                  onClick={() => setFilter(sev)}
                  className={`hidden rounded px-1.5 py-0.5 font-mono text-[9px] font-semibold sm:inline ${
                    filter === sev
                      ? 'bg-cyan-500/20 text-cyan-200'
                      : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {sev}
                </button>
              ))}
              <button
                onClick={handleCopyJson}
                title="Copy JSON"
                className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={onClear}
                title="Clear events"
                className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}
          <button
            onClick={onTogglePause}
            title={paused ? 'Resume stream' : 'Pause stream'}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-cyan-300"
          >
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          </button>
          <button
            onClick={() => setExpanded((v) => !v)}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            {expanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Expanded Console Stream */}
      {expanded && (
        <div className="flex-1 overflow-y-auto border-t border-hud-border/60 px-4 py-2 font-mono text-[11px]">
          {visible.map((ev) => (
            <div
              key={ev.id}
              className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 border-b border-hud-border/25 py-1 hover:bg-obsidian-850/60"
            >
              <span className="text-slate-500">{ev.timestamp}</span>
              <span className={`w-16 rounded border px-1.5 text-center text-[9px] font-bold ${SEV_COLOR[ev.severity]}`}>
                {ev.severity}
              </span>
              <span className="w-32 truncate text-cyan-300">{ev.source}</span>
              <span className="text-indigo-300/90">{ev.topic}</span>
              <span className="flex-1 text-slate-300">{ev.message}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
