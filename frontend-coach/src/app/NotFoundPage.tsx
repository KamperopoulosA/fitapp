import { Link } from 'react-router-dom';
import { Card } from '../shared/components/Card';
import { StatusPill } from '../shared/components/StatusPill';

export function NotFoundPage() {
  return (
    <Card title="Page not found" action={<StatusPill label="404" tone="muted" />}>
      <p className="text-sm text-[var(--muted)]">
        This Density Coach route does not exist. Head back to the coach home to continue the session loop.
      </p>
      <Link
        to="/today"
        className="mt-5 inline-flex rounded-md bg-slate-950 px-4 py-3 text-sm font-bold text-white hover:bg-slate-800"
      >
        Back to Today
      </Link>
    </Card>
  );
}
