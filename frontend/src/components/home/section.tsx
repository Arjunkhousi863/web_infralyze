import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export function HomeContainer({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('site-container', className)}>{children}</div>;
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        {eyebrow ? <p className="text-sm font-semibold text-brand">{eyebrow}</p> : null}
        <h2 className="mt-2 text-xl font-bold tracking-tight text-navy sm:text-2xl">{title}</h2>
        {description ? (
          <p className="mt-3 text-base leading-7 text-muted">{description}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
