'use client';

import { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Circle, Clock, Search } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface MaterialItem {
  id: number;
  slug: string;
  title: string;
  category: 'TWK' | 'TIU' | 'TKP';
  subtopic: string;
  summary: string;
  content: string;
  readMinutes: number;
  isCompleted: boolean;
}

function renderMarkdownLite(md: string): string {
  const escaped = md
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const lines = escaped.split('\n');
  const html: string[] = [];
  let inUl = false;
  let inOl = false;

  const closeLists = () => {
    if (inUl) {
      html.push('</ul>');
      inUl = false;
    }
    if (inOl) {
      html.push('</ol>');
      inOl = false;
    }
  };

  const inlineFormat = (text: string) =>
    text
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>');

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      closeLists();
      continue;
    }
    if (line.startsWith('### ')) {
      closeLists();
      html.push(`<h3>${inlineFormat(line.slice(4))}</h3>`);
    } else if (line.startsWith('## ')) {
      closeLists();
      html.push(`<h2>${inlineFormat(line.slice(3))}</h2>`);
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      if (inOl) {
        html.push('</ol>');
        inOl = false;
      }
      if (!inUl) {
        html.push('<ul>');
        inUl = true;
      }
      html.push(`<li>${inlineFormat(line.slice(2))}</li>`);
    } else if (/^\d+\.\s+/.test(line)) {
      if (inUl) {
        html.push('</ul>');
        inUl = false;
      }
      if (!inOl) {
        html.push('<ol>');
        inOl = true;
      }
      html.push(`<li>${inlineFormat(line.replace(/^\d+\.\s+/, ''))}</li>`);
    } else {
      closeLists();
      html.push(`<p>${inlineFormat(line)}</p>`);
    }
  }
  closeLists();
  return html.join('\n');
}

export function MateriClient({ initialMaterials }: { initialMaterials: MaterialItem[] }) {
  const [items, setItems] = useState<MaterialItem[]>(initialMaterials);
  const [category, setCategory] = useState<'ALL' | 'TWK' | 'TIU' | 'TKP'>('ALL');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(initialMaterials[0]?.id ?? null);
  const [toggling, setToggling] = useState(false);

  const filtered = useMemo(() => {
    return items.filter((m) => {
      if (category !== 'ALL' && m.category !== category) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          m.title.toLowerCase().includes(q) ||
          m.subtopic.toLowerCase().includes(q) ||
          m.summary.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, category, query]);

  const active = items.find((m) => m.id === selectedId) || filtered[0] || null;
  const completedCount = items.filter((m) => m.isCompleted).length;

  async function toggleComplete(id: number) {
    setToggling(true);
    try {
      const res = await fetch(`/api/materials/${id}/progress`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setItems((prev) =>
          prev.map((m) => (m.id === id ? { ...m, isCompleted: data.completed } : m))
        );
      }
    } finally {
      setToggling(false);
    }
  }

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-12">
      {/* Left Syllabus Rail */}
      <aside className="lg:col-span-4">
        <div className="rounded-lg border border-paper-300 bg-white p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari modul atau pasal..."
              className="w-full rounded-md border border-paper-300 bg-paper-50 py-2 pl-9 pr-3 text-xs text-ink-900 outline-none focus:border-ink-900 focus:bg-white"
            />
          </div>

          <div className="mt-3 flex gap-1.5">
            {(['ALL', 'TWK', 'TIU', 'TKP'] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={cn(
                  'flex-1 rounded py-1.5 font-mono text-[11px] font-semibold transition-colors',
                  category === cat
                    ? 'bg-ink-950 text-white'
                    : 'bg-paper-100 text-ink-600 hover:bg-paper-200'
                )}
              >
                {cat === 'ALL' ? 'Semua' : cat}
              </button>
            ))}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-paper-200 pt-3 font-mono text-[11px] text-ink-500">
            <span>Progres Baca</span>
            <span>
              {completedCount}/{items.length} selesai
            </span>
          </div>

          <div className="mt-3 max-h-[60vh] space-y-1.5 overflow-y-auto pr-1">
            {filtered.map((m) => {
              const isSelected = active?.id === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => setSelectedId(m.id)}
                  className={cn(
                    'w-full rounded-md border p-3 text-left transition-colors',
                    isSelected
                      ? 'border-ink-900 bg-paper-50'
                      : 'border-transparent hover:border-paper-200 hover:bg-paper-50/70'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-garuda-700">
                      {m.category} · {m.subtopic}
                    </span>
                    {m.isCompleted ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                    ) : (
                      <Circle className="h-3.5 w-3.5 shrink-0 text-paper-300" />
                    )}
                  </div>
                  <p className="mt-1 text-xs font-semibold leading-snug text-ink-950">{m.title}</p>
                </button>
              );
            })}
            {filtered.length === 0 ? (
              <p className="py-8 text-center text-xs text-ink-500">Tidak ada modul yang cocok.</p>
            ) : null}
          </div>
        </div>
      </aside>

      {/* Right Reading Canvas */}
      <article className="rounded-lg border border-paper-300 bg-white p-6 sm:p-8 lg:col-span-8">
        {active ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-paper-200 pb-5">
              <div>
                <div className="flex items-center gap-2 font-mono text-xs text-ink-500">
                  <span className="rounded bg-paper-200 px-2 py-0.5 font-semibold text-ink-900">
                    {active.category}
                  </span>
                  <span>{active.subtopic}</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" /> {active.readMinutes} menit baca
                  </span>
                </div>
                <h2 className="mt-2 font-serif text-2xl font-medium leading-snug text-ink-950 sm:text-3xl">
                  {active.title}
                </h2>
              </div>

              <button
                onClick={() => toggleComplete(active.id)}
                disabled={toggling}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors',
                  active.isCompleted
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                    : 'border-ink-900 bg-white text-ink-900 hover:bg-ink-900 hover:text-white'
                )}
              >
                <CheckCircle2 className="h-4 w-4" />
                {active.isCompleted ? 'Selesai Dipelajari' : 'Tandai Selesai'}
              </button>
            </div>

            {active.summary ? (
              <div className="mt-5 rounded-md border-l-2 border-garuda-600 bg-paper-50 px-4 py-3 text-sm text-ink-700">
                {active.summary}
              </div>
            ) : null}

            <div
              className="editorial-prose mt-6 text-[15px]"
              dangerouslySetInnerHTML={{ __html: renderMarkdownLite(active.content) }}
            />
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <BookOpen className="h-10 w-10 text-paper-300" />
            <p className="mt-3 text-sm font-medium text-ink-700">Pilih modul materi di sebelah kiri.</p>
          </div>
        )}
      </article>
    </div>
  );
}
