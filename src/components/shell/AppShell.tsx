import Link from 'next/link';
import { Cloud, FolderKanban, LayoutTemplate, LogOut } from 'lucide-react';
import { Logo } from './Logo';
import { ThemeToggle } from '@/components/theme/ThemeProvider';

type Section = 'projects' | 'templates' | 'catalog';

export function AppShell({ email, children, current = 'projects' }: { email: string; children: React.ReactNode; current?: Section }) {
  const links = [
    { href: '/dashboard', label: 'Projects', Icon: FolderKanban, section: 'projects' },
    { href: '/templates', label: 'Templates', Icon: LayoutTemplate, section: 'templates' },
    { href: '/catalog', label: 'Cloud catalog', Icon: Cloud, section: 'catalog' },
  ];
  const nav = (mobile = false) => (
    <nav className={mobile ? 'flex gap-2 overflow-x-auto px-4 py-2 md:hidden' : 'space-y-1 px-3 text-sm'}>
      {links.map(({ href, label, Icon, section }) => {
        const active = current === section;
        return (
          <Link key={href} href={href} className={`${mobile ? 'shrink-0' : 'flex'} items-center gap-2 rounded-md px-3 py-2 font-medium ${active ? 'bg-slate-200/60 text-ink' : 'text-muted hover:bg-slate-100 hover:text-ink'}`}>
            <Icon size={16} /> {label}
          </Link>
        );
      })}
      {mobile && <ThemeToggle className="ml-auto" />}
    </nav>
  );
  const signOut = (
    <form action="/auth/signout" method="post">
      <button className="btn btn-ghost w-full !justify-start" type="submit"><LogOut size={15} /> Sign out</button>
    </form>
  );
  return (
    <div className="flex min-h-screen bg-white">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-line bg-slate-50/60 md:flex">
        <div className="px-5 py-4"><Link href="/dashboard"><Logo /></Link></div>
        {nav()}
        <div className="mt-auto border-t border-line p-3 text-sm">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="truncate px-3 text-muted">{email}</p>
            <ThemeToggle />
          </div>
          {signOut}
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between border-b border-line px-4 py-3 md:hidden"><Logo /><div className="w-32">{signOut}</div></div>
        {nav(true)}
        <main className="mx-auto max-w-6xl px-8 py-7">{children}</main>
      </div>
    </div>
  );
}
