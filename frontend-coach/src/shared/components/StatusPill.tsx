type StatusTone = 'ready' | 'work' | 'review' | 'muted';

const toneClasses: Record<StatusTone, string> = {
  ready: 'bg-teal-50 text-teal-800 ring-teal-200',
  work: 'bg-amber-50 text-amber-800 ring-amber-200',
  review: 'bg-indigo-50 text-indigo-800 ring-indigo-200',
  muted: 'bg-slate-100 text-slate-700 ring-slate-200',
};

type StatusPillProps = {
  label: string;
  tone?: StatusTone;
};

export function StatusPill({ label, tone = 'muted' }: StatusPillProps) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${toneClasses[tone]}`}>
      {label}
    </span>
  );
}

