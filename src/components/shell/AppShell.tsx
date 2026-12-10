import Link from 'next/link';
import { FolderKanban, LogOut } from 'lucide-react';
import { Logo } from './Logo';

export function AppShell({ email, children }: { email: string; children: React.ReactNode }) {
  const signOut = (
    <form action="/auth/signout" method="post">
      <button className="btn btn-ghost w-full !justify-start" type="submit"><LogOut size={15} /> Sign out</button>
    </form>
  );
  return (
    <div className="flex min-h-screen bg-white">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-line bg-slate-50/60 md:flex">
        <div className="px-5 py-4"><Link href="/dashboard"><Logo /></Link></div>
        <nav className="px-3 text-sm">
          <Link href="/dashboard" className="flex items-center gap-2 rounded-md bg-slate-200/60 px-3 py-2 font-medium"><FolderKanban size={16} /> Projects</Link>
        </nav>
        <div className="mt-auto border-t border-line p-3 text-sm">
          <p className="truncate px-3 pb-2 text-muted">{email}</p>
          {signOut}
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between border-b border-line px-4 py-3 md:hidden"><Logo /><div className="w-32">{signOut}</div></div>
        <main className="mx-auto max-w-6xl px-8 py-7">{children}</main>
      </div>
    </div>
  );
}
