import React, { useMemo, useState } from 'react';
import { Archive, Database, Plus, RotateCcw, Search } from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { MemoryRecord, MemoryType } from '../types/jarvis';

interface MemoryViewProps {
  memories: MemoryRecord[];
  onToggleActive: (id: string) => void;
  onAddMemory: (summary: string, type: MemoryType, tags: string[]) => void;
}

const TYPE_TONE: Record<MemoryType, 'indigo' | 'cyan' | 'emerald'> = {
  procedural: 'emerald',
  semantic: 'indigo',
  episodic: 'cyan',
};

export const MemoryView: React.FC<MemoryViewProps> = ({
  memories,
  onToggleActive,
  onAddMemory,
}) => {
  const [filterType, setFilterType] = useState<'all' | MemoryType>('all');
  const [search, setSearch] = useState('');
  const [showArchived, setShowArchived] = useState(true);
  const [draftSummary, setDraftSummary] = useState('');
  const [draftType, setDraftType] = useState<MemoryType>('procedural');
  const [draftTags, setDraftTags] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return memories.filter((m) => {
      if (filterType !== 'all' && m.memory_type !== filterType) return false;
      if (!showArchived && !m.is_active) return false;
      if (q) {
        const hay = `${m.summary} ${m.content} ${m.tags.join(' ')} ${m.source}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [memories, filterType, search, showArchived]);

  const counts = {
    all: memories.length,
    procedural: memories.filter((m) => m.memory_type === 'procedural').length,
    semantic: memories.filter((m) => m.memory_type === 'semantic').length,
    episodic: memories.filter((m) => m.memory_type === 'episodic').length,
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const s = draftSummary.trim();
    if (!s) return;
    const tags = draftTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    onAddMemory(s, draftType, tags);
    setDraftSummary('');
    setDraftTags('');
  };

  return (
    <div className="space-y-4 pb-6 animate-fade-in">
      <div className="hud-panel flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-indigo-400" />
            <h1 className="font-display text-lg font-bold text-white">
              Cognitive Memory Lifecycle (Phase 3)
            </h1>
            <StatusBadge label="SQLITE + EMBEDDINGS" tone="indigo" />
          </div>
          <p className="mt-1 font-mono text-[11px] text-slate-400">
            agent_engine/memory/models.py · MemoryRecord schema: semantic / episodic / procedural
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'procedural', 'semantic', 'episodic'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={`rounded-lg border px-2.5 py-1 font-mono text-[10px] font-semibold uppercase transition ${
                filterType === t
                  ? 'border-indigo-400/60 bg-indigo-500/20 text-indigo-200'
                  : 'border-hud-border bg-obsidian-900/70 text-slate-400 hover:text-slate-200'
              }`}
            >
              {t} ({counts[t]})
            </button>
          ))}
        </div>
      </div>

      {/* Add Memory Bar + Search */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <form onSubmit={handleAdd} className="hud-panel flex flex-col gap-2 p-3.5 sm:flex-row lg:col-span-8">
          <select
            value={draftType}
            onChange={(e) => setDraftType(e.target.value as MemoryType)}
            className="rounded-lg border border-hud-border bg-obsidian-950 px-2.5 py-2 font-mono text-xs text-slate-200"
          >
            <option value="procedural">procedural</option>
            <option value="semantic">semantic</option>
            <option value="episodic">episodic</option>
          </select>
          <input
            value={draftSummary}
            onChange={(e) => setDraftSummary(e.target.value)}
            placeholder="Record new durable memory item..."
            className="flex-1 rounded-lg border border-hud-border bg-obsidian-950 px-3 py-2 font-mono text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-indigo-400/70"
          />
          <input
            value={draftTags}
            onChange={(e) => setDraftTags(e.target.value)}
            placeholder="tags (comma)"
            className="w-32 rounded-lg border border-hud-border bg-obsidian-950 px-2.5 py-2 font-mono text-xs text-slate-200 placeholder-slate-500 outline-none focus:border-indigo-400/70"
          />
          <button
            type="submit"
            className="inline-flex shrink-0 items-center justify-center gap-1 rounded-lg border border-indigo-400/50 bg-indigo-500/20 px-3 py-2 font-mono text-xs font-semibold text-indigo-200 hover:bg-indigo-500/30"
          >
            <Plus className="h-3.5 w-3.5" /> STORE
          </button>
        </form>

        <div className="hud-panel flex items-center gap-2 p-3.5 lg:col-span-4">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search memory..."
              className="w-full rounded-lg border border-hud-border bg-obsidian-950 py-2 pl-8 pr-2.5 font-mono text-xs text-slate-100 outline-none focus:border-cyan-400/60"
            />
          </div>
          <button
            onClick={() => setShowArchived((v) => !v)}
            className={`shrink-0 rounded-lg border px-2.5 py-2 font-mono text-[10px] ${
              showArchived
                ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200'
                : 'border-hud-border bg-obsidian-900 text-slate-400'
            }`}
          >
            {showArchived ? 'ALL' : 'ACTIVE'}
          </button>
        </div>
      </div>

      {/* Memory Records Grid */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {filtered.map((mem) => (
          <div
            key={mem.memory_id}
            className={`hud-panel p-4 transition ${!mem.is_active ? 'opacity-65' : ''}`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge label={mem.memory_type} tone={TYPE_TONE[mem.memory_type]} />
                <span className="font-mono text-[10px] text-slate-500">{mem.memory_id}</span>
                {!mem.is_active && <StatusBadge label="ARCHIVED" tone="slate" />}
              </div>
              <button
                onClick={() => onToggleActive(mem.memory_id)}
                title={mem.is_active ? 'Archive record' : 'Restore record'}
                className="inline-flex items-center gap-1 rounded border border-hud-border bg-obsidian-900 px-2 py-1 font-mono text-[10px] text-slate-300 hover:border-cyan-400/50 hover:text-white"
              >
                {mem.is_active ? (
                  <>
                    <Archive className="h-3 w-3" /> ARCHIVE
                  </>
                ) : (
                  <>
                    <RotateCcw className="h-3 w-3" /> RESTORE
                  </>
                )}
              </button>
            </div>

            <h3 className="mt-2.5 text-sm font-semibold text-slate-100">{mem.summary}</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">{mem.content}</p>

            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between font-mono text-[10px] text-slate-400">
                  <span>Confidence</span>
                  <span className="text-emerald-300">{(mem.confidence * 100).toFixed(0)}%</span>
                </div>
                <div className="mt-1 h-1 rounded-full bg-obsidian-700">
                  <div
                    className="h-full rounded-full bg-emerald-400"
                    style={{ width: `${mem.confidence * 100}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between font-mono text-[10px] text-slate-400">
                  <span>Importance</span>
                  <span className="text-indigo-300">{(mem.importance * 100).toFixed(0)}%</span>
                </div>
                <div className="mt-1 h-1 rounded-full bg-obsidian-700">
                  <div
                    className="h-full rounded-full bg-indigo-400"
                    style={{ width: `${mem.importance * 100}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-hud-border/50 pt-2.5">
              <div className="flex flex-wrap gap-1">
                {mem.tags.map((tag) => (
                  <span key={tag} className="rounded bg-obsidian-950 px-1.5 py-0.5 font-mono text-[9px] text-slate-400">
                    #{tag}
                  </span>
                ))}
              </div>
              <span className="font-mono text-[10px] text-slate-500">
                {mem.source} · {mem.ttl_label}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
