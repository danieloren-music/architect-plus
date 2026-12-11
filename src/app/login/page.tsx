'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { toast } from 'sonner';
import { Logo } from '@/components/shell/Logo';
import { ThemeToggle } from '@/components/theme/ThemeProvider';
import { createClient } from '@/lib/supabase/client';

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const next = params.get('next');
  const dest = next && next.startsWith('/') && !next.startsWith('//') ? next : '/dashboard';

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const normalizedFirstName = firstName.trim();
    const normalizedLastName = lastName.trim();
    if (mode === 'signup' && (!normalizedFirstName || !normalizedLastName)) {
      toast.error('Enter your first and last name.');
      return;
    }

    setBusy(true);
    const supabase = createClient();
    if (mode === 'signin') {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) return toast.error(error.message);
      router.replace(dest);
      router.refresh();
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { first_name: normalizedFirstName, last_name: normalizedLastName },
          emailRedirectTo: `${location.origin}/auth/callback`,
        },
      });
      setBusy(false);
      if (error) return toast.error(error.message);
      if (data.session) { router.replace(dest); router.refresh(); }
      else toast.success('Account created. Check your email to confirm it, then sign in.');
    }
  }

  return (
    <form onSubmit={submit} className="w-full max-w-lg rounded-2xl border border-line bg-white p-9 shadow-md sm:p-11">
      <Logo size={30} variant="white" />
      <h1 className="mt-8 text-2xl font-semibold">{mode === 'signin' ? 'Sign in to your workspace' : 'Create your account'}</h1>
      <p className="mt-2 text-base text-muted">Design AWS, Azure, Google Cloud and hybrid architectures, then export them for review.</p>
      {params.get('error') && <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">That confirmation link expired. Sign in or request a new one.</p>}
      <div className="mt-7 space-y-5">
        {mode === 'signup' && (
          <>
            <div><label className="label" htmlFor="firstName">First name</label><input id="firstName" type="text" required maxLength={80} autoComplete="given-name" className="input" value={firstName} onChange={(e) => setFirstName(e.target.value)} /></div>
            <div><label className="label" htmlFor="lastName">Last name</label><input id="lastName" type="text" required maxLength={80} autoComplete="family-name" className="input" value={lastName} onChange={(e) => setLastName(e.target.value)} /></div>
          </>
        )}
        <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" required autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div><label className="label" htmlFor="password">Password</label><input id="password" type="password" required minLength={8} autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} className="input" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
      </div>
      <button className="btn btn-primary mt-7 w-full !py-3 text-base" disabled={busy}>{busy ? 'Working…' : mode === 'signin' ? 'Sign in' : 'Create account'}</button>
      <button type="button" className="mt-4 w-full text-center text-sm text-cobalt hover:underline" onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}>
        {mode === 'signin' ? 'New here? Create an account' : 'Already have an account? Sign in'}
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main className="relative grid min-h-screen place-items-center px-4">
      <ThemeToggle className="absolute right-4 top-4" />
      <Suspense><LoginForm /></Suspense>
    </main>
  );
}
