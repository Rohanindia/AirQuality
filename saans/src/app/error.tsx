'use client';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center" role="alert">
      <svg width="64" height="64" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="10" stroke="var(--color-danger)" strokeWidth="2" />
        <path d="M12 8v4m0 4h.01" stroke="var(--color-danger)" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <h2 className="text-2xl font-bold">Something went wrong</h2>
      <p className="max-w-md text-[var(--color-muted)]">
        {error.message || 'An unexpected error occurred. Please try again.'}
      </p>
      <button
        onClick={reset}
        className="rounded-lg bg-[var(--color-primary)] px-6 py-3 font-medium text-[var(--color-primary-foreground)] hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        Try again
      </button>
    </div>
  );
}
