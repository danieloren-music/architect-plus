import { redirect } from 'next/navigation';
import { AppShell } from '@/components/shell/AppShell';
import { CloudCatalog } from '@/components/shell/CloudCatalog';
import { createClient } from '@/lib/supabase/server';

export default async function CatalogPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  return <AppShell email={user.email ?? ''} current="catalog"><CloudCatalog /></AppShell>;
}
