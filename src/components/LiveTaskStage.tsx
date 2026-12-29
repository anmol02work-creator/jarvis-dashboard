import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Code2,
  FileText,
  FolderOpen,
  Globe,
  Keyboard,
  Lock,
  MousePointer2,
  ShieldAlert,
  Terminal,
  X,
} from 'lucide-react';
import { TaskScenario, TaskStep } from '../types/cockpit';

interface LiveTaskStageProps {
  scenario: TaskScenario;
  stepIndex: number;
  awaitingPermission: boolean;
  onStopTask: () => void;
}

export const LiveTaskStage: React.FC<LiveTaskStageProps> = ({
  scenario,
  stepIndex,
  awaitingPermission,
  onStopTask,
}) => {
  const step: TaskStep = scenario.steps[Math.min(stepIndex, scenario.steps.length - 1)];
  const progressPct = Math.round(((stepIndex + 1) / scenario.steps.length) * 100);

  // Smoothly typewrite characters when step has typedText
  const [typedPreview, setTypedPreview] = useState('');
  const [rippleKey, setRippleKey] = useState(0);

  useEffect(() => {
    setTypedPreview('');
    if (step.click) setRippleKey((k) => k + 1);
    if (!step.typedText) return;
    let idx = 0;
    const target = step.typedText;
    const interval = window.setInterval(() => {
      idx += 1;
      setTypedPreview(target.slice(0, idx));
      if (idx >= target.length) window.clearInterval(interval);
    }, 38);
    return () => window.clearInterval(interval);
  }, [step]);

  const activeScene = step.scene;

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-cyan-500/30 bg-[#050911] shadow-[0_20px_60px_-20px_rgba(34,211,238,0.22)]">
      {/* Live Desktop Top Bar Chrome */}
      <div className="flex h-10 shrink-0 items-center justify-between gap-2 border-b border-hud-border/80 bg-obsidian-900/95 px-3.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
          </div>
          <div className="h-3.5 w-px bg-hud-border" />
          <span className="inline-flex items-center gap-1.5 truncate font-mono text-[11px] font-medium text-slate-200">
            <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
            LIVE DESKTOP — {scenario.title}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] text-cyan-300 sm:inline">
            {step.agent}
          </span>
          <button
            onClick={onStopTask}
            className="inline-flex items-center gap-1 rounded-md border border-hud-border bg-obsidian-800 px-2 py-0.5 font-mono text-[10px] text-slate-300 transition hover:border-rose-400/50 hover:text-rose-200"
          >
            <X className="h-3 w-3" /> CLOSE
          </button>
        </div>
      </div>

      {/* Simulated Live Desktop Viewport */}
      <div className="relative flex-1 overflow-hidden bg-gradient-to-br from-[#060C18] via-[#070E1C] to-[#050912] p-4 sm:p-6">
        {/* Subtle desktop wallpaper grid */}
        <div className="pointer-events-none absolute inset-0 hud-grid opacity-55" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,rgba(34,211,238,0.08),transparent_45%)]" />

        {/* Active Application Window */}
        <div className="relative mx-auto flex h-full max-w-4xl flex-col overflow-hidden rounded-xl border border-slate-700/70 bg-obsidian-900/95 shadow-2xl transition-all duration-500">
          {/* App Window Title Bar */}
          <div className="flex h-9 shrink-0 items-center justify-between border-b border-slate-800 bg-obsidian-850 px-3">
            <div className="flex items-center gap-2 font-mono text-[11px] text-slate-300">
              {activeScene === 'terminal' && <Terminal className="h-3.5 w-3.5 text-cyan-400" />}
              {activeScene === 'explorer' && <FolderOpen className="h-3.5 w-3.5 text-amber-400" />}
              {activeScene === 'editor' && <Code2 className="h-3.5 w-3.5 text-indigo-400" />}
              {activeScene === 'browser' && <Globe className="h-3.5 w-3.5 text-emerald-400" />}
              <span className="truncate">
                {activeScene === 'terminal' && 'Windows PowerShell — C:\\JARVIS'}
                {activeScene === 'explorer' && 'File Explorer — Downloads & JARVIS\\artifacts'}
                {activeScene === 'editor' && 'VS Code — feature_flags.py'}
                {activeScene === 'browser' && 'Chromium — Playwright Controlled'}
              </span>
            </div>
            <span className="font-mono text-[10px] text-slate-500">
              STEP {stepIndex + 1}/{scenario.steps.length}
            </span>
          </div>

          {/* App Body */}
          <div className="relative flex-1 overflow-hidden p-4 font-mono text-xs">
            {/* TERMINAL SCENE */}
            {activeScene === 'terminal' && (
              <div className="space-y-2 text-slate-200">
                {(step.terminalLines ?? []).map((line, i) => (
                  <div
                    key={i}
                    className={`transition-all duration-300 ${
                      line.includes('passed')
                        ? 'font-semibold text-emerald-400'
                        : line.includes('AWAITING')
                          ? 'text-amber-300 animate-pulse'
                          : line.startsWith('PS ')
                            ? 'text-cyan-300'
                            : 'text-slate-300'
                    }`}
                  >
                    {line}
                  </div>
                ))}
                {typedPreview && (
                  <div className="text-cyan-200">
                    <span className="text-slate-500">$ </span>
                    {typedPreview}
                    <span className="ml-0.5 inline-block h-3.5 w-1.5 bg-cyan-400 align-middle animate-pulse" />
                  </div>
                )}
              </div>
            )}

            {/* FILE EXPLORER SCENE */}
            {activeScene === 'explorer' && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {(step.explorerFiles ?? []).map((f) => (
                  <div
                    key={f.name}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 transition-all duration-500 ${
                      f.status === 'moved'
                        ? 'border-emerald-500/45 bg-emerald-500/10 text-emerald-200'
                        : f.status === 'selected'
                          ? 'border-cyan-400/70 bg-cyan-500/15 text-cyan-100 scale-[1.01]'
                          : 'border-slate-800 bg-obsidian-950/70 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="h-4 w-4 shrink-0" />
                      <span className="truncate">{f.name}</span>
                    </div>
                    {f.status === 'moved' ? (
                      <span className="shrink-0 text-[10px] text-emerald-300">→ {f.dest}</span>
                    ) : f.status === 'selected' ? (
                      <span className="shrink-0 text-[10px] text-cyan-300">SELECTED</span>
                    ) : null}
                  </div>
                ))}
              </div>
            )}

            {/* CODE EDITOR SCENE */}
            {activeScene === 'editor' && (
              <div className="space-y-1.5 text-[11px] sm:text-xs">
                <div className="text-slate-500">36 | # Model A advisory controls</div>
                <div className="text-slate-300">37 | model_a_enabled: bool = True</div>
                <div className="text-slate-300">38 | model_a_logging_mode: bool = True</div>
                <div
                  className={`rounded px-2 py-1 transition-all duration-500 ${
                    step.editorLine?.includes('✓ saved')
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                      : step.editorLine?.includes('pending')
                        ? 'bg-amber-500/15 text-amber-200 border border-amber-500/35'
                        : 'bg-cyan-500/10 text-cyan-200 border border-cyan-500/25'
                  }`}
                >
                  39 | {typedPreview || step.editorLine}
                  <span className="ml-0.5 inline-block h-3.5 w-1.5 bg-cyan-400 align-middle animate-pulse" />
                </div>
                <div className="text-slate-500">40 |</div>
                <div className="text-slate-500">41 | # Model B state mismatch controls</div>
                <div className="text-slate-300">42 | model_b_enabled: bool = True</div>
              </div>
            )}

            {/* BROWSER SCENE */}
            {activeScene === 'browser' && (
              <div className="flex h-full flex-col gap-3">
                <div className="flex items-center gap-2 rounded-lg border border-slate-700 bg-obsidian-950 px-3 py-1.5 text-[11px] text-slate-300">
                  <Lock className="h-3 w-3 shrink-0 text-emerald-400" />
                  <span className="truncate">{step.browserUrl}</span>
                </div>
                <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-slate-800/80 bg-obsidian-950/70 p-4 text-center">
                  <Globe className="mb-2 h-8 w-8 text-cyan-400/80" />
                  <div className="text-sm font-semibold text-white">lakshay-manocha / JARVIS</div>
                  <div className="mt-1 text-[11px] text-cyan-300">branch: jarvis-architecture-upgrade</div>
                  <div className="mt-3 rounded-full border border-hud-border bg-obsidian-900 px-3 py-1 text-[11px] text-slate-300">
                    {step.browserStatus}
                  </div>
                </div>
              </div>
            )}

            {/* Permission Pause Overlay inside viewport */}
            {awaitingPermission && (
              <div className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-3 rounded-xl border border-amber-400/60 bg-amber-950/90 px-4 py-2.5 backdrop-blur-md animate-fade-in">
                <div className="flex items-center gap-2.5 text-amber-100">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400 animate-pulse" />
                  <div>
                    <div className="text-xs font-semibold">Paused — Waiting for Permission</div>
                    <div className="text-[10px] text-amber-200/80">
                      Click Allow or Deny in the Permissions panel on the right (Y / N).
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Animated Bezier-style Autonomous Mouse Cursor */}
        <div
          className="pointer-events-none absolute z-20 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ left: `${step.cursorX}%`, top: `${step.cursorY}%` }}
        >
          {step.click && (
            <span
              key={rippleKey}
              className="absolute -left-3 -top-3 h-7 w-7 rounded-full border border-cyan-400/80 bg-cyan-400/20 animate-ping"
            />
          )}
          <MousePointer2 className="h-5 w-5 fill-cyan-300 text-obsidian-950 drop-shadow-[0_0_8px_rgba(34,211,238,0.9)]" />
          <span className="ml-4 -mt-1 inline-block whitespace-nowrap rounded bg-cyan-500/90 px-1.5 py-0.5 font-mono text-[9px] font-bold text-obsidian-950 shadow">
            {step.agent}
          </span>
        </div>

        {/* Live Virtual Hotkey / Typing Pill */}
        {(step.hotkey || typedPreview) && (
          <div className="pointer-events-none absolute bottom-3 left-4 z-20 flex items-center gap-2 rounded-lg border border-hud-border bg-obsidian-950/90 px-3 py-1.5 font-mono text-[10px] text-slate-200 shadow-lg backdrop-blur-md">
            <Keyboard className="h-3.5 w-3.5 text-cyan-400" />
            {step.hotkey && (
              <kbd className="rounded border border-cyan-500/40 bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-cyan-200">
                {step.hotkey}
              </kbd>
            )}
            {typedPreview && <span className="max-w-[200px] truncate text-slate-300">{typedPreview}</span>}
          </div>
        )}
      </div>

      {/* Bottom Live Step Progress Strip */}
      <div className="shrink-0 border-t border-hud-border/80 bg-obsidian-900/95 px-4 py-2.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
            <span className="truncate font-medium text-slate-100">{step.label}</span>
          </div>
          <span className="shrink-0 font-mono text-[11px] font-semibold text-cyan-300">
            {progressPct}%
          </span>
        </div>
        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-obsidian-800">
          <div
            className={`h-full rounded-full transition-all duration-500 ease-out ${
              awaitingPermission
                ? 'bg-gradient-to-r from-amber-400 to-amber-300'
                : 'bg-gradient-to-r from-cyan-400 via-indigo-400 to-emerald-400'
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>
    </div>
  );
};
