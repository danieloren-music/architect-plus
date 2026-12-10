'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bot, MousePointer2, Pencil, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { layoutDiagram } from '@/lib/diagram/layout';
import { TEMPLATES } from '@/lib/diagram/templates';
import { createClient } from '@/lib/supabase/client';
import { Modal, timeAgo } from './Modal';

type Item = { id: string; title: string; mode: 'manual' | 'ai'; updated_at: string };

export function ProjectView({ projectId, initial }: { projectId: string; initial: Item[] }) {
  const supabase = useMemo(() => createClient(), []);
  const [items, setItems] = useState(initial);
  const [creating, setCreating] = useState<false | 'choose' | 'manual' | 'ai'>(false);
  const [renaming, setRenaming] = useState<Item | null>(null);
  const [deleting, setDeleting] = useState<Item | null>(null);

  return (
    <>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Architectures</h2>
        <button className="btn btn-primary" onClick={() => setCreating('choose')}><Plus size={16} /> Create a new architecture</button>
      </div>

      <div className="mt-5 grid max-w-xl grid-cols-2 gap-3">
        <button onClick={() => setCreating('manual')} className="flex flex-col items-center gap-2 rounded-lg border border-line bg-slate-50/60 px-4 py-6 text-sm text-muted transition-colors hover:border-cobalt hover:text-cobalt"><MousePointer2 size={22} /> Build manually</button>
        <button onClick={() => setCreating('ai')} className="flex flex-col items-center gap-2 rounded-lg border border-line bg-slate-50/60 px-4 py-6 text-sm text-muted transition-colors hover:border-cobalt hover:text-cobalt"><Bot size={22} /> Build with AI assistant</button>
      </div>

      <div className="mt-6 overflow-hidden rounded-lg border border-line bg-white">
        {items.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="font-medium">No architectures in this project yet.</p>
            <p className="mt-1 text-sm text-muted">Sketch one by hand or describe it to the AI assistant.</p>
            <button className="btn btn-primary mt-4" onClick={() => setCreating('choose')}><Plus size={16} /> Create a new architecture</button>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {items.map((d) => (
              <li key={d.id} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50/70">
                <span className="grid h-8 w-8 place-items-center rounded-md bg-slate-100 text-muted">{d.mode === 'ai' ? <Bot size={16} /> : <MousePointer2 size={16} />}</span>
                <Link href={`/diagrams/${d.id}`} className="min-w-0 flex-1">
                  <span className="block truncate font-medium hover:text-cobalt">{d.title}</span>
                  <span className="text-xs text-muted">{d.mode === 'ai' ? 'AI assistant' : 'Manual'} — updated {timeAgo(d.updated_at)}</span>
                </Link>
                <button className="btn btn-ghost !p-1.5" aria-label={`Rename ${d.title}`} onClick={() => setRenaming(d)}><Pencil size={15} /></button>
                <button className="btn btn-ghost !p-1.5 text-red-700" aria-label={`Delete ${d.title}`} onClick={() => setDeleting(d)}><Trash2 size={15} /></button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {creating && <NewArchitectureModal projectId={projectId} initialMode={creating === 'choose' ? null : creating} onClose={() => setCreating(false)} />}

      {renaming && (
        <RenameModal item={renaming} onClose={() => setRenaming(null)} onSave={async (title) => {
          const { error } = await supabase.from('diagrams').update({ title }).eq('id', renaming.id);
          if (error) return toast.error('Could not rename the diagram.');
          setItems((xs) => xs.map((x) => (x.id === renaming.id ? { ...x, title, updated_at: new Date().toISOString() } : x)));
          setRenaming(null);
        }} />
      )}

      {deleting && (
        <Modal title="Delete architecture" onClose={() => setDeleting(null)}>
          <p className="text-sm">Delete <strong>{deleting.title}</strong>? This cannot be undone.</p>
          <div className="mt-5 flex justify-end gap-2">
            <button className="btn" onClick={() => setDeleting(null)}>Cancel</button>
            <button className="btn btn-danger" onClick={async () => {
              const { error } = await supabase.from('diagrams').delete().eq('id', deleting.id);
              if (error) return toast.error('Could not delete the diagram.');
              setItems((xs) => xs.filter((x) => x.id !== deleting.id));
              setDeleting(null);
            }}>Delete architecture</button>
          </div>
        </Modal>
      )}
    </>
  );
}

function RenameModal({ item, onClose, onSave }: { item: Item; onClose: () => void; onSave: (t: string) => void }) {
  const [title, setTitle] = useState(item.title);
  return (
    <Modal title="Rename architecture" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (title.trim()) onSave(title.trim()); }} className="space-y-4">
        <input className="input" autoFocus maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Architecture title" />
        <div className="flex justify-end gap-2"><button type="button" className="btn" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={!title.trim()}>Save name</button></div>
      </form>
    </Modal>
  );
}

function NewArchitectureModal({ projectId, initialMode, onClose }: { projectId: string; initialMode: 'manual' | 'ai' | null; onClose: () => void }) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [mode, setMode] = useState<'manual' | 'ai' | null>(initialMode);
  const [template, setTemplate] = useState('blank');
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState(false);

  async function create() {
    if (!mode) return;
    setBusy(true);
    const tpl = TEMPLATES.find((t) => t.key === template) ?? TEMPLATES[0];
    const data = mode === 'manual' ? layoutDiagram(tpl.data) : layoutDiagram(TEMPLATES[0].data);
    const { data: row, error } = await supabase
      .from('diagrams')
      .insert({ project_id: projectId, title: title.trim() || (mode === 'ai' ? 'AI-assisted architecture' : tpl.key === 'blank' ? 'Untitled architecture' : tpl.label), mode, data })
      .select('id')
      .single();
    if (error || !row) { setBusy(false); return toast.error('Could not create the architecture. Try again.'); }
    router.push(`/diagrams/${row.id}`);
  }

  const tile = (m: 'manual' | 'ai', Icon: typeof Bot, name: string, text: string) => (
    <button type="button" onClick={() => setMode(m)} className={`rounded-lg border p-4 text-left transition-colors ${mode === m ? 'border-cobalt bg-cobalt-soft ring-1 ring-cobalt' : 'border-line hover:bg-slate-50'}`} aria-pressed={mode === m}>
      <Icon size={20} className="text-cobalt" />
      <span className="mt-3 block font-semibold">{name}</span>
      <span className="mt-1 block text-sm text-muted">{text}</span>
    </button>
  );

  return (
    <Modal title="Create a new architecture" onClose={onClose} wide>
      <div className="grid gap-3 sm:grid-cols-2">
        {tile('manual', MousePointer2, 'Build manually', 'Drag cloud components onto a canvas, group them into VPCs and subnets, and connect them.')}
        {tile('ai', Bot, 'Build with AI assistant', 'Describe requirements or upload CSV, Word, Excel and image files. Refine the result in chat.')}
      </div>
      {mode && (
        <div className="mt-5 space-y-4">
          <div><label className="label" htmlFor="dtitle">Name</label><input id="dtitle" className="input" maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Production platform, target state" /></div>
          {mode === 'manual' && (
            <fieldset>
              <legend className="label">Starting point</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {TEMPLATES.map((t) => (
                  <label key={t.key} className={`cursor-pointer rounded-md border p-3 text-sm ${template === t.key ? 'border-cobalt bg-cobalt-soft' : 'border-line hover:bg-slate-50'}`}>
                    <input type="radio" name="tpl" className="sr-only" checked={template === t.key} onChange={() => setTemplate(t.key)} />
                    <span className="block font-medium">{t.label}</span><span className="text-muted">{t.description}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <div className="flex justify-end gap-2"><button className="btn" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={create} disabled={busy}>{busy ? 'Creating…' : 'Open canvas'}</button></div>
        </div>
      )}
    </Modal>
  );
}
