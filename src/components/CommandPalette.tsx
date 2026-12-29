import React, { useEffect, useState } from 'react';
import { ArrowRight, OctagonX, Play, Search, X } from 'lucide-react';
import { NavView } from '../types/jarvis';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (view: NavView) => void;
  onStepDag: () => void;
  onTriggerStop: () => void;
}

const COMMANDS = [
  { id: 'nav-overview', label: 'Go to Command Deck (Overview)', group: 'Navigate', action: 'overview' as NavView },
  { id: 'nav-dag', label: 'Go to Agent Brain & DAG Graph', group: 'Navigate', action: 'dag' as NavView },
  { id: 'nav-models', label: 'Go to Model A & B Lab + Guard', group: 'Navigate', action: 'models' as NavView },
  { id: 'nav-agents', label: 'Go to Desktop Automation Agents', group: 'Navigate', action: 'agents' as NavView },
  { id: 'nav-memory', label: 'Go to Cognitive Memory Lifecycle', group: 'Navigate', action: 'memory' as NavView },
  { id: 'nav-safety', label: 'Go to Safety, Feature Flags & AC Audit', group: 'Navigate', action: 'safety' as NavView },
  { id: 'act-step', label: 'Step DAG Execution Pipeline', group: 'Action', action: 'STEP_DAG' },
  { id: 'act-stop', label: 'Trigger Emergency Kill-Switch (Ctrl+Alt+F12)', group: 'Safety', action: 'KILL_SWITCH' },
];

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  onNavigate,
  onStepDag,
  onTriggerStop,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  if (!open) return null;

  const filtered = COMMANDS.filter((c) =>
    `${c.label} ${c.group}`.toLowerCase().includes(query.toLowerCase())
  );

  const runCommand = (action: string) => {
    if (action === 'STEP_DAG') onStepDag();
    else if (action === 'KILL_SWITCH') onTriggerStop();
    else onNavigate(action as NavView);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 pt-24 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-xl border border-cyan-500/40 bg-obsidian-850 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-hud-border px-4 py-3">
          <Search className="h-4 w-4 text-cyan-400" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to module or execute command..."
            className="flex-1 bg-transparent font-mono text-sm text-white placeholder-slate-500 outline-none"
          />
          <button onClick={onClose} className="rounded p-1 text-slate-400 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-72 overflow-y-auto p-2">
          {filtered.map((cmd) => (
            <button
              key={cmd.id}
              onClick={() => runCommand(cmd.action)}
              className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left transition hover:bg-cyan-500/10"
            >
              <div className="flex items-center gap-2.5">
                {cmd.action === 'KILL_SWITCH' ? (
                  <OctagonX className="h-4 w-4 text-rose-400" />
                ) : cmd.action === 'STEP_DAG' ? (
                  <Play className="h-4 w-4 text-amber-400" />
                ) : (
                  <ArrowRight className="h-4 w-4 text-cyan-400" />
                )}
                <span className="text-xs font-medium text-slate-100">{cmd.label}</span>
              </div>
              <span className="font-mono text-[9px] uppercase text-slate-500">{cmd.group}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
