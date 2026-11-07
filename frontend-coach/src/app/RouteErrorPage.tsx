import { Link, useRouteError } from 'react-router-dom';

export function RouteErrorPage() {
  const error = useRouteError();
  const message = error instanceof Error ? error.message : 'Something went wrong.';

  return (
    <div className="min-h-screen bg-[#f6f2eb] px-4 py-8 text-[var(--text)]">
      <section className="mx-auto max-w-xl rounded-lg border border-slate-200 bg-[var(--surface)] p-5 shadow-soft">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-700">Density Coach</p>
        <h1 className="mt-2 text-2xl font-bold text-[var(--text)]">Session flow needs a reset</h1>
        <p className="mt-3 text-sm text-[var(--muted)]">{message}</p>
        <Link className="mt-5 inline-flex rounded-md bg-slate-950 px-4 py-2 text-sm font-bold text-white" to="/today">
          Back to Today
        </Link>
      </section>
    </div>
  );
}
