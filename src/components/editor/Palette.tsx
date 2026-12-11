'use client';
import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CATEGORY_LABEL, GROUP_STYLE, PROVIDER_STYLE, SERVICES, type Provider } from '@/lib/catalog';
import type { GroupType } from '@/lib/diagram/schema';
import { CATEGORY_ICON } from './nodes';

export type PaletteItem =
  | { type: 'node'; kind: string; label: string }
  | { type: 'group'; groupType: GroupType; label: string };

export const DRAG_MIME = 'application/architect';

const GROUPS: GroupType[] = ['account', 'region', 'vpc', 'vnet', 'subnet', 'security', 'onprem', 'generic'];

export function Palette({ onAdd }: { onAdd: (item: PaletteItem) => void }) {
  const [q, setQ] = useState('');
  const [tab, setTab] = useState<'all' | Provider>('all');

  const grouped = useMemo(() => {
    const m = new Map<string, typeof SERVICES>();
    SERVICES.filter((s) => (tab === 'all' || s.provider === tab) && `${s.label} ${s.key}`.toLowerCase().includes(q.toLowerCase())).forEach((s) => {
      const k = `${s.provider === 'generic' || s.provider === 'onprem' ? PROVIDER_STYLE[s.provider].label : PROVIDER_STYLE[s.provider].label} / ${CATEGORY_LABEL[s.category]}`;
      m.set(k, [...(m.get(k) ?? []), s]);
    });
    return [...m.entries()];
  }, [q, tab]);

  const drag = (e: React.DragEvent, item: PaletteItem) => {
    e.dataTransfer.setData(DRAG_MIME, JSON.stringify(item));
    e.dataTransfer.effectAllowed = 'copy';
  };

  return (
    <div className="flex h-full flex-col">
      <div className="space-y-2 border-b border-line p-3">
        <div className="relative"><Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-faint" /><input className="input !py-1.5 pl-8" placeholder="Search components" aria-label="Search components" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="flex gap-1 text-xs">
          {(['all', 'aws', 'azure', 'gcp', 'generic', 'onprem'] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`rounded px-2 py-1 font-medium ${tab === t ? 'bg-cobalt text-white' : 'text-muted hover:bg-slate-100'}`}>{t === 'all' ? 'All' : PROVIDER_STYLE[t].label}</button>
          ))}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-3 text-sm">
        <p className="mb-3 text-xs text-muted">Drag onto the canvas, or click to add. Drop inside a boundary to group.</p>
        {!q && (
          <section className="mb-4">
            <h3 className="mb-1.5 text-xs font-semibold text-muted">Boundaries</h3>
            <div className="grid grid-cols-2 gap-1.5">
              {GROUPS.map((g) => (
                <button key={g} draggable onDragStart={(e) => drag(e, { type: 'group', groupType: g, label: GROUP_STYLE[g].label })} onClick={() => onAdd({ type: 'group', groupType: g, label: GROUP_STYLE[g].label })}
                  className="truncate rounded-md border px-2 py-1.5 text-left text-xs font-medium hover:bg-slate-50" style={{ borderColor: GROUP_STYLE[g].color, borderStyle: GROUP_STYLE[g].dashed ? 'dashed' : 'solid', color: GROUP_STYLE[g].color }}>
                  {GROUP_STYLE[g].label}
                </button>
              ))}
            </div>
          </section>
        )}
        {grouped.map(([title, list]) => (
          <section key={title} className="mb-4">
            <h3 className="mb-1.5 text-xs font-semibold text-muted">{title}</h3>
            <div className="grid grid-cols-2 gap-1.5">
              {list.map((s) => {
                const Icon = CATEGORY_ICON[s.category];
                const st = PROVIDER_STYLE[s.provider];
                return (
                  <button key={s.key} draggable onDragStart={(e) => drag(e, { type: 'node', kind: s.key, label: s.label })} onClick={() => onAdd({ type: 'node', kind: s.key, label: s.label })}
                    className="flex items-center gap-1.5 rounded-md border border-line bg-white px-1.5 py-1.5 text-left text-xs hover:border-cobalt hover:bg-cobalt-soft/40">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded" style={{ background: st.bg, color: st.fg }}><Icon size={13} /></span>
                    <span className="truncate">{s.label}</span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
        {!grouped.length && <p className="py-6 text-center text-muted">No components match “{q}”.</p>}
      </div>
    </div>
  );
}
