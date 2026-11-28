import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
      <h2 className="text-4xl font-bold">404</h2>
      <p className="text-lg text-[var(--color-muted)]">Page not found</p>
      <Link
        href="/"
        className="rounded-lg bg-[var(--color-primary)] px-6 py-3 font-medium text-[var(--color-primary-foreground)] hover:opacity-90"
      >
        Go home
      </Link>
    </div>
  );
}
