'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Loader2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { createClient } from '@/lib/supabase/client';
import { layoutDiagram } from '@/lib/diagram/layout';
import { TEMPLATES } from '@/lib/diagram/templates';

type ProjectOption = { id: string; name: string };

export function TemplateLibrary({ projects }: { projects: ProjectOption[] }) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [projectId, setProjectId] = useState(projects[0]?.id ?? '');
  const [busy, setBusy] = useState<string | null>(null);

  async function create(templateKey: string) {
    const template = TEMPLATES.find((item) => item.key === templateKey);
    if (!template || !projectId || busy) return;
    setBusy(templateKey);
    const { data, error } = await supabase.from('diagrams').insert({
      project_id: projectId,
      title: template.key === 'blank' ? 'Untitled architecture' : template.label,
      mode: 'manual',
      data: layoutDiagram(template.data),
    }).select('id').single();
    if (error || !data) {
      setBusy(null);
      toast.error('Could not create a diagram from this template.');
      return;
    }
    router.push(`/diagrams/${data.id}`);
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Architecture templates</h1>
      <p className="mt-1 text-sm text-muted">Start a project diagram with a provider-specific reference architecture.</p>
      {!projects.length ? (
        <div className="mt-6 rounded-lg border border-line p-6">
          <p className="font-medium">Create a project to use a template.</p>
          <Link href="/dashboard" className="btn btn-primary mt-4">Go to projects <ArrowRight size={15} /></Link>
        </div>
      ) : (
        <>
          <div className="mt-5 max-w-sm">
            <label className="label" htmlFor="template-project">Add the diagram to</label>
            <select id="template-project" className="input" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
              {projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
            </select>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {TEMPLATES.filter((template) => template.key !== 'blank').map((template) => (
              <article key={template.key} className="flex flex-col rounded-lg border border-line bg-white p-5">
                <h2 className="font-semibold">{template.label}</h2>
                <p className="mt-2 flex-1 text-sm text-muted">{template.description}</p>
                <button className="btn btn-primary mt-5 self-start" onClick={() => create(template.key)} disabled={!!busy}>
                  {busy === template.key ? <Loader2 size={15} className="animate-spin" /> : <ArrowRight size={15} />}
                  {busy === template.key ? 'Creating…' : 'Use template'}
                </button>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
