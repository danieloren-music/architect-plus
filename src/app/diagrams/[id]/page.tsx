import { notFound, redirect } from 'next/navigation';
import { DiagramEditor } from '@/components/editor/DiagramEditor';
import { createClient } from '@/lib/supabase/server';
import type { CloudFocus } from '@/lib/diagram/schema';
import type { DiagramRow } from '@/types';

export default async function DiagramPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: diagram } = await supabase.from('diagrams').select('*').eq('id', id).maybeSingle();
  if (!diagram) notFound();
  const { data: project } = await supabase.from('projects').select('id,name,cloud_focus').eq('id', diagram.project_id).maybeSingle();
  if (!project) notFound();

  return <DiagramEditor diagram={diagram as DiagramRow} project={project as { id: string; name: string; cloud_focus: CloudFocus }} />;
}
