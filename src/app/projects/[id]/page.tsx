import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell';
import { FOCUS_LABEL } from '@/components/shell/Modal';
import { ProjectView } from '@/components/shell/ProjectView';
import { createClient } from '@/lib/supabase/server';
import type { CloudFocus } from '@/lib/diagram/schema';

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: project } = await supabase.from('projects').select('id,name,cloud_focus,description').eq('id', id).maybeSingle();
  if (!project) notFound();
  const { data: diagrams } = await supabase.from('diagrams').select('id,title,mode,updated_at').eq('project_id', id).order('updated_at', { ascending: false });

  return (
    <AppShell email={user.email ?? ''} current="projects">
      <Link href="/dashboard" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-ink"><ArrowLeft size={14} /> All projects</Link>
      <div className="mb-6">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">{project.name}</h1>
          <span className="rounded bg-cobalt-soft px-2 py-0.5 text-xs font-medium text-cobalt">{FOCUS_LABEL[project.cloud_focus as CloudFocus]}</span>
        </div>
        {project.description && <p className="mt-1 max-w-2xl text-sm text-muted">{project.description}</p>}
      </div>
      <ProjectView projectId={project.id} initial={(diagrams ?? []) as { id: string; title: string; mode: 'manual' | 'ai'; updated_at: string }[]} />
    </AppShell>
  );
}
