'use client';
import Link from 'next/link';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { createClient } from '@/lib/supabase/client';
import type { CloudFocus } from '@/lib/diagram/schema';
import type { ProjectRow } from '@/types';
import { FOCUS_LABEL, Modal, timeAgo } from './Modal';

type Editing = { mode: 'create' } | { mode: 'rename'; project: ProjectRow } | { mode: 'delete'; project: ProjectRow } | null;

export function ProjectsTable({ initial }: { initial: ProjectRow[] }) {
  const supabase = useMemo(() => createClient(), []);
  const [projects, setProjects] = useState(initial);
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'all' | 'recent' | CloudFocus>('all');
  const [editing, setEditing] = useState<Editing>(null);

  const weekAgo = Date.now() - 7 * 86400_000;
  const shown = projects.filter((p) => (tab === 'all' || (tab === 'recent' ? new Date(p.updated_at).getTime() > weekAgo : p.cloud_focus === tab)) && `${p.name} ${p.description}`.toLowerCase().includes(query.toLowerCase()));

  const tabs: ['all' | 'recent' | CloudFocus, string][] = [['all', 'All'], ['recent', 'Recents'], ['aws', 'AWS'], ['azure', 'Azure'], ['gcp', 'Google Cloud'], ['multi', 'Multi-cloud']];
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-1" role="tablist">
          {tabs.map(([k, label]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-md px-3 py-1.5 text-sm ${tab === k ? 'bg-slate-100 font-semibold text-ink' : 'text-muted hover:text-ink'}`}>{label}</button>
          ))}
        </div>
        <div className="relative ml-auto w-64">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
          <input className="input pl-9" placeholder="Search projects" aria-label="Search projects" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <button className="btn btn-primary" onClick={() => setEditing({ mode: 'create' })}><Plus size={16} /> New project</button>
      </div>

      <button onClick={() => setEditing({ mode: 'create' })} className="mt-6 flex w-60 flex-col items-center gap-2 rounded-lg border border-line bg-slate-50/60 px-6 py-7 text-sm text-muted transition-colors hover:border-cobalt hover:text-cobalt">
        <Plus size={22} /> Create a project
      </button>

      <div className="mt-8">
        {shown.length === 0 ? (
          <div className="border-t border-line px-6 py-14 text-center">
            <p className="font-medium">{projects.length ? 'No projects match your filters.' : 'No projects yet.'}</p>
            {!projects.length && <p className="mt-1 text-sm text-muted">Create a project, then add your first architecture to it.</p>}
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted">
              <tr><th className="py-2 pr-4 font-medium">Name</th><th className="px-4 py-2 font-medium">Cloud</th><th className="px-4 py-2 font-medium">Diagrams</th><th className="px-4 py-2 font-medium">Created</th><th className="px-4 py-2 font-medium">Edited</th><th className="w-20" /></tr>
            </thead>
            <tbody>
              {shown.map((p) => (
                <tr key={p.id} className="border-t border-line hover:bg-slate-50">
                  <td className="py-3 pr-4">
                    <Link href={`/projects/${p.id}`} className="font-medium text-ink hover:text-cobalt">{p.name}</Link>
                    {p.description && <p className="mt-0.5 line-clamp-1 max-w-md text-muted">{p.description}</p>}
                  </td>
                  <td className="px-4 py-3"><span className="rounded bg-cobalt-soft px-2 py-0.5 text-xs font-medium text-cobalt">{FOCUS_LABEL[p.cloud_focus]}</span></td>
                  <td className="px-4 py-3 tabular-nums">{p.diagrams?.[0]?.count ?? 0}</td>
                  <td className="px-4 py-3 text-muted">{timeAgo(p.created_at)}</td>
                  <td className="px-4 py-3 text-muted">{timeAgo(p.updated_at)}</td>
                  <td className="py-3">
                    <div className="flex justify-end gap-1">
                      <button className="btn btn-ghost !p-1.5" aria-label={`Rename ${p.name}`} onClick={() => setEditing({ mode: 'rename', project: p })}><Pencil size={15} /></button>
                      <button className="btn btn-ghost !p-1.5 text-red-700" aria-label={`Delete ${p.name}`} onClick={() => setEditing({ mode: 'delete', project: p })}><Trash2 size={15} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {editing && (editing.mode === 'delete' ? (
        <Modal title="Delete project" onClose={() => setEditing(null)}>
          <p className="text-sm">Delete <strong>{editing.project.name}</strong> and all of its diagrams? This cannot be undone.</p>
          <div className="mt-5 flex justify-end gap-2">
            <button className="btn" onClick={() => setEditing(null)}>Cancel</button>
            <button className="btn btn-danger" onClick={async () => {
              const { error } = await supabase.from('projects').delete().eq('id', editing.project.id);
              if (error) return toast.error('Could not delete the project. Try again.');
              setProjects((ps) => ps.filter((x) => x.id !== editing.project.id));
              setEditing(null);
              toast.success('Project deleted');
            }}>Delete project</button>
          </div>
        </Modal>
      ) : (
        <ProjectForm
          existing={editing.mode === 'rename' ? editing.project : undefined}
          onClose={() => setEditing(null)}
          onSaved={(p, isNew) => { setProjects((ps) => (isNew ? [p, ...ps] : ps.map((x) => (x.id === p.id ? { ...x, ...p } : x)))); setEditing(null); toast.success(isNew ? 'Project created' : 'Project updated'); }}
        />
      ))}
    </>
  );
}

function ProjectForm({ existing, onClose, onSaved }: { existing?: ProjectRow; onClose: () => void; onSaved: (p: ProjectRow, isNew: boolean) => void }) {
  const supabase = useMemo(() => createClient(), []);
  const [name, setName] = useState(existing?.name ?? '');
  const [cloud, setCloud] = useState<CloudFocus>(existing?.cloud_focus ?? 'multi');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const values = { name: name.trim(), cloud_focus: cloud, description: description.trim() };
    const q = existing
      ? supabase.from('projects').update(values).eq('id', existing.id)
      : supabase.from('projects').insert(values);
    const { data, error } = await q.select('id,name,cloud_focus,description,created_at,updated_at,diagrams(count)').single();
    setBusy(false);
    if (error || !data) return toast.error('Could not save the project. Check the name and try again.');
    onSaved(data as ProjectRow, !existing);
  }

  return (
    <Modal title={existing ? 'Edit project' : 'New project'} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <div><label className="label" htmlFor="pname">Project name</label><input id="pname" className="input" required maxLength={120} autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Customer portal migration" /></div>
        <fieldset>
          <legend className="label">Cloud focus</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(['aws', 'azure', 'gcp', 'multi'] as const).map((c) => (
              <label key={c} className={`cursor-pointer rounded-md border px-3 py-2 text-center text-sm ${cloud === c ? 'border-cobalt bg-cobalt-soft font-medium text-cobalt' : 'border-line hover:bg-slate-50'}`}>
                <input type="radio" name="cloud" className="sr-only" checked={cloud === c} onChange={() => setCloud(c)} />{FOCUS_LABEL[c]}
              </label>
            ))}
          </div>
        </fieldset>
        <div><label className="label" htmlFor="pdesc">Description</label><textarea id="pdesc" className="input" rows={3} maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What is this system and who is it for?" /></div>
        <div className="flex justify-end gap-2"><button type="button" className="btn" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={busy || !name.trim()}>{existing ? 'Save changes' : 'Create project'}</button></div>
      </form>
    </Modal>
  );
}
