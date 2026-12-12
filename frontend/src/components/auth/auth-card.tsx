import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '@/components/brand/logo';
import { Card } from '@/components/ui/card';

export function AuthCard({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2">
      <div className="hidden lg:block">
        <Logo />
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-navy">
          The QC desk for Madhya Pradesh highway work.
        </h1>
        <ul className="mt-6 space-y-3 text-sm leading-6 text-muted">
          <li>SOR lookup from category to item, with acceptance on the same screen.</li>
          <li>Circulars, code summaries, and lab notes in one search.</li>
          <li>Admin accounts open the desk. Everyone else stays in the library.</li>
        </ul>
        <Link to="/" className="mt-6 inline-block text-sm font-bold text-brand">
          Back to the library
        </Link>
      </div>
      <Card className="p-6 sm:p-8">
        <h2 className="text-2xl font-extrabold text-navy">{title}</h2>
        <p className="mt-1 text-sm text-muted">{subtitle}</p>
        <div className="mt-6">{children}</div>
        <div className="mt-6 text-sm text-muted">{footer}</div>
      </Card>
    </div>
  );
}
