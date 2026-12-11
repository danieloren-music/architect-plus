import { redirect } from 'next/navigation';
import { AppShell } from '@/components/shell/AppShell';
import { TemplateLibrary } from '@/components/shell/TemplateLibrary';
import { createClient } from '@/lib/supabase/server';

export default async function TemplatesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const { data: projects } = await supabase.from('projects').select('id,name').order('updated_at', { ascending: false });

  return <AppShell email={user.email ?? ''} current="templates"><TemplateLibrary projects={projects ?? []} /></AppShell>;
}
