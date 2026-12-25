import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/cn';

export function Container({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return <div className={cn('site-container', className)}>{children}</div>;
}

export function PageShell({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn('site-container py-8 sm:py-10', className)}>
      {children}
    </div>
  );
}

export function PageTitle({
  title,
  subtitle,
  actions,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-3 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between',
        className,
      )}
    >
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight text-navy sm:text-3xl">{title}</h1>
        {subtitle ? <p className="mt-2 max-w-3xl text-sm leading-6 text-muted sm:text-base">{subtitle}</p> : null}
      </div>
      {actions ? <div className="shrink-0">{actions}</div> : null}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  wide = false,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  wide?: boolean;
}) {
  return (
    <div className="relative overflow-hidden border-b border-line bg-white">
      <div
        aria-hidden="true"
        className="bg-grid pointer-events-none absolute inset-0 opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]"
      />
      <Container wide={wide} className="relative py-10 sm:py-12">
        {eyebrow ? <p className="text-sm font-semibold text-brand">{eyebrow}</p> : null}
        <h1 className="mt-2 max-w-3xl text-3xl font-bold tracking-tight text-navy sm:text-4xl">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-3 max-w-3xl text-base leading-7 text-muted">{subtitle}</p>
        ) : null}
      </Container>
    </div>
  );
}

export function Breadcrumbs({ items }: { items: Array<{ label: string; to?: string }> }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-5 text-sm text-muted">
      <ol className="flex flex-wrap items-center gap-2">
        {items.map((item, index) => (
          <li key={`${item.label}-${index}`} className="flex items-center gap-2">
            {index > 0 ? (
              <span aria-hidden="true" className="text-slate-300">
                /
              </span>
            ) : null}
            {item.to ? (
              <Link to={item.to} className="font-medium transition-colors hover:text-brand">
                {item.label}
              </Link>
            ) : (
              <span className="font-semibold text-ink">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
