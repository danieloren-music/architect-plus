'use client';

export default function GlobalError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto grid min-h-screen max-w-md place-items-center px-6">
      <div>
        <h1 className="text-xl font-semibold">Something broke on this page</h1>
        <p className="mt-2 text-sm text-muted">{error.message || 'An unexpected error occurred.'} Your saved work is not affected.</p>
        <button className="btn btn-primary mt-4" onClick={reset}>Reload this page</button>
      </div>
    </main>
  );
}
