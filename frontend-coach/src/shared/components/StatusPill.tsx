type StatusTone = 'ready' | 'work' | 'review' | 'muted';

type StatusPillProps = {
  label: string;
  tone?: StatusTone;
};

export function StatusPill({ label, tone = 'muted' }: StatusPillProps) {
  return (
    <span className={`status-pill status-${tone}`}>
      {label}
    </span>
  );
}
