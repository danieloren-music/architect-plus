import { redirect } from 'next/navigation';
import { AppShell } from '@/components/shell/AppShell';
import { ProjectsTable } from '@/components/shell/ProjectsTable';
import { createClient } from '@/lib/supabase/server';
import type { ProjectRow } from '@/types';

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const { data } = await supabase
    .from('projects')
    .select('id,name,cloud_focus,description,created_at,updated_at,diagrams(count)')
    .order('updated_at', { ascending: false });

  return (
    <AppShell email={user.email ?? ''} current="projects">
      <ProjectsTable initial={(data ?? []) as ProjectRow[]} />
    </AppShell>
  );
}
