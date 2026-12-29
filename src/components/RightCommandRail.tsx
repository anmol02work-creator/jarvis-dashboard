import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  MessageSquare,
  Send,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import { ChatMessage, PermissionRequest } from '../types/cockpit';
import { BusEvent, EventSeverity } from '../types/jarvis';

interface RightCommandRailProps {
  events: BusEvent[];
  onClearEvents: () => void;
  messages: ChatMessage[];
  onSendMessage: (text: string) => void;
  pendingPermission: PermissionRequest | null;
  onAllowPermission: () => void;
  onDenyPermission: () => void;
  stopped: boolean;
}

const SEV_STYLE: Record<EventSeverity, string> = {
  INFO: 'text-cyan-300',
  WARN: 'text-amber-300',
  GUARD: 'text-indigo-300',
  CRITICAL: 'text-rose-400',
};

export const RightCommandRail: React.FC<RightCommandRailProps> = ({
  events,
  onClearEvents,
  messages,
  onSendMessage,
  pendingPermission,
  onAllowPermission,
  onDenyPermission,
  stopped,
}) => {
  const [chatInput, setChatInput] = useState('');
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  // Keyboard shortcuts Y / N when a permission request is active
  useEffect(() => {
    if (!pendingPermission) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key.toLowerCase() === 'y') {
        e.preventDefault();
        onAllowPermission();
      } else if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        onDenyPermission();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pendingPermission, onAllowPermission, onDenyPermission]);

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    onSendMessage(trimmed);
    setChatInput('');
  };

  return (
    <aside className="flex h-full w-full flex-col gap-2.5 overflow-hidden">
      {/* 1. LOGS SECTION (Top — matches sketch) */}
      <section className="hud-panel flex min-h-0 flex-[1.05] flex-col overflow-hidden">
        <div className="flex h-9 shrink-0 items-center justify-between border-b border-hud-border/70 px-3">
          <div className="flex items-center gap-2">
            <Terminal className="h-3.5 w-3.5 text-cyan-400" />
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-200">
              Live Logs
            </span>
            <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[9px] text-cyan-300">
              {events.length}
            </span>
          </div>
          <button
            onClick={onClearEvents}
            title="Clear logs"
            className="rounded p-1 text-slate-500 transition hover:bg-slate-800 hover:text-slate-200"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-2 font-mono text-[10.5px] leading-relaxed">
          {events.length === 0 ? (
            <div className="py-4 text-center text-slate-500">No events yet.</div>
          ) : (
            events.slice(0, 30).map((ev) => (
              <div
                key={ev.id}
                className="border-b border-hud-border/25 py-1.5 last:border-b-0 animate-fade-in"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-semibold ${SEV_STYLE[ev.severity]}`}>
                    [{ev.source}]
                  </span>
                  <span className="text-[9.5px] text-slate-500">{ev.timestamp}</span>
                </div>
                <p className="mt-0.5 text-slate-300 break-words">{ev.message}</p>
              </div>
            ))
          )}
        </div>
      </section>

      {/* 2. CHAT HISTORY SECTION (Middle — matches sketch) */}
      <section className="hud-panel flex min-h-0 flex-[1.15] flex-col overflow-hidden">
        <div className="flex h-9 shrink-0 items-center justify-between border-b border-hud-border/70 px-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-3.5 w-3.5 text-indigo-400" />
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-200">
              Chat History
            </span>
          </div>
          <span className="font-mono text-[9px] text-slate-500">{messages.length} msgs</span>
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto px-3 py-2.5">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${
                m.role === 'user' ? 'items-end' : 'items-start'
              } animate-fade-in`}
            >
              <div
                className={`max-w-[92%] rounded-xl px-2.5 py-1.5 text-[11.5px] leading-snug ${
                  m.role === 'user'
                    ? 'border border-cyan-500/35 bg-cyan-500/15 text-cyan-50'
                    : m.role === 'system'
                      ? 'border border-amber-500/30 bg-amber-500/10 font-mono text-[10px] text-amber-200'
                      : 'border border-hud-border/80 bg-obsidian-900/90 text-slate-200'
                }`}
              >
                {m.text}
              </div>
              <span className="mt-0.5 px-1 font-mono text-[9px] text-slate-500">
                {m.role === 'user' ? 'You' : m.role === 'system' ? 'Guard' : 'JARVIS'} · {m.timestamp}
              </span>
            </div>
          ))}
          <div ref={chatEndRef} />
        </div>

        <form onSubmit={handleChatSubmit} className="flex shrink-0 items-center gap-1.5 border-t border-hud-border/70 p-2">
          <input
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            disabled={stopped}
            placeholder={stopped ? 'System stopped' : 'Message JARVIS...'}
            className="min-w-0 flex-1 rounded-lg border border-hud-border bg-obsidian-950/85 px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-cyan-400/60 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={stopped}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-cyan-400/45 bg-cyan-500/15 text-cyan-200 transition hover:bg-cyan-500/25 disabled:opacity-40"
            aria-label="Send message"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </form>
      </section>

      {/* 3. PERMISSIONS: ALLOW | DENY (Bottom — matches sketch!) */}
      <section
        className={`hud-panel shrink-0 overflow-hidden transition-all duration-300 ${
          pendingPermission
            ? 'border-amber-400/70 bg-amber-950/20 shadow-[0_0_24px_-6px_rgba(245,158,11,0.4)]'
            : ''
        }`}
      >
        <div className="flex h-8 items-center justify-between border-b border-hud-border/70 px-3">
          <div className="flex items-center gap-1.5">
            {pendingPermission ? (
              <ShieldAlert className="h-3.5 w-3.5 text-amber-400 animate-pulse" />
            ) : (
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            )}
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-200">
              Permissions
            </span>
          </div>
          {pendingPermission ? (
            <span className="rounded border border-amber-400/45 bg-amber-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-200">
              {pendingPermission.risk} RISK
            </span>
          ) : (
            <span className="font-mono text-[9px] text-emerald-400">STANDBY</span>
          )}
        </div>

        <div className="p-3">
          {pendingPermission ? (
            <div className="space-y-2.5 animate-fade-in">
              <div>
                <div className="text-xs font-semibold text-white">{pendingPermission.action}</div>
                <div className="mt-0.5 truncate font-mono text-[10px] text-amber-200/90">
                  {pendingPermission.target}
                </div>
                <p className="mt-1 text-[10.5px] leading-snug text-slate-300">
                  {pendingPermission.rationale}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={onAllowPermission}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-400/60 bg-emerald-500/20 py-2 font-mono text-[11px] font-bold text-emerald-200 transition hover:bg-emerald-500/35 hover:shadow-hud-emerald"
                >
                  <Check className="h-3.5 w-3.5" /> ALLOW (Y)
                </button>
                <button
                  onClick={onDenyPermission}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-500/60 bg-rose-500/20 py-2 font-mono text-[11px] font-bold text-rose-200 transition hover:bg-rose-500/35 hover:shadow-hud-rose"
                >
                  <X className="h-3.5 w-3.5" /> DENY (N)
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
              <span>No action awaiting approval.</span>
              <div className="flex gap-1.5 opacity-45">
                <span className="rounded border border-emerald-500/30 px-2 py-0.5 font-mono text-[9px] text-emerald-300">
                  ALLOW
                </span>
                <span className="rounded border border-rose-500/30 px-2 py-0.5 font-mono text-[9px] text-rose-300">
                  DENY
                </span>
              </div>
            </div>
          )}
        </div>
      </section>
    </aside>
  );
};
