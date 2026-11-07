import type { PropsWithChildren, ReactNode } from 'react';

type CardProps = PropsWithChildren<{
  title?: string;
  eyebrow?: string;
  action?: ReactNode;
  className?: string;
}>;

export function Card({ title, eyebrow, action, className = '', children }: CardProps) {
  return (
    <section className={`app-card ${className}`}>
      {(title || eyebrow || action) && (
        <div className="mb-4 flex min-w-0 flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {eyebrow && <p className="section-kicker">{eyebrow}</p>}
            {title && <h2 className="mt-1 break-words text-xl font-bold leading-6 text-[var(--text)]">{title}</h2>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      {children}
    </section>
  );
}
