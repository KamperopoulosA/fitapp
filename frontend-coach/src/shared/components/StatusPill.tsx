type StatusTone = 'ready' | 'work' | 'review' | 'muted';

const toneClasses: Record<StatusTone, string> = {
  ready: 'bg-[#baf7ef] text-[#006f64] ring-[#8ee9de]',
  work: 'bg-[#fff1d8] text-[#8a5200] ring-[#ffd28a]',
  review: 'bg-[#eef0ff] text-[#303a8f] ring-[#cfd4ff]',
  muted: 'bg-[#f2eff1] text-[#3f414a] ring-[#d8d2d9]',
};

type StatusPillProps = {
  label: string;
  tone?: StatusTone;
};

export function StatusPill({ label, tone = 'muted' }: StatusPillProps) {
  return (
    <span className={`inline-flex max-w-full rounded-full px-3 py-1.5 text-center text-[11px] font-black uppercase tracking-[0.08em] ring-1 ${toneClasses[tone]}`}>
      {label}
    </span>
  );
}
