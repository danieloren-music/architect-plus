'use client';

export default function EditorError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="grid h-screen place-items-center px-6">
      <div className="max-w-md text-center">
        <h1 className="text-lg font-semibold">The canvas hit a problem</h1>
        <p className="mt-2 text-sm text-muted">{error.message || 'An unexpected error occurred.'} Changes saved before this point are safe.</p>
        <button className="btn btn-primary mt-4" onClick={reset}>Reopen canvas</button>
      </div>
    </div>
  );
}
