import { Link } from 'react-router-dom';
import { Card } from './Card';
import { StatusPill } from './StatusPill';

type ApiErrorCardProps = {
  title: string;
  message?: string;
  actionHref?: string;
  actionLabel?: string;
};

export function ApiErrorCard({ title, message, actionHref = '/today', actionLabel = 'Back to Today' }: ApiErrorCardProps) {
  return (
    <Card title={title} action={<StatusPill label="Error" tone="work" />}>
      <p className="text-sm text-[var(--muted)]">{message ?? 'The latest data could not be loaded. Try again in a moment.'}</p>
      <Link
        to={actionHref}
        className="mt-5 inline-flex rounded-md bg-slate-950 px-4 py-3 text-sm font-bold text-white hover:bg-slate-800"
      >
        {actionLabel}
      </Link>
    </Card>
  );
}
