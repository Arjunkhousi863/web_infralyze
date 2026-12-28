import { ArrowLeft, Check } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '@/components/brand/logo';
import { useToast } from '@/hooks/use-toast';

const points = [
  'SOR lookup from category to item, with acceptance on the same screen.',
  'Circulars, code summaries, and lab notes in one search.',
  'Admin accounts open the desk. Everyone else stays in the library.',
];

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
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="bg-grid-dark sticky top-0 hidden h-dvh flex-col justify-between overflow-hidden bg-navy p-10 text-white lg:flex xl:p-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-brand/30 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-cyan/20 blur-3xl"
        />
        <Link to="/" aria-label="Infralyze home" className="relative w-fit">
          <Logo className="h-14 w-14 rounded-xl ring-2 ring-white/15" />
        </Link>
        <div className="relative">
          <h1 className="max-w-md text-3xl font-bold leading-tight tracking-tight xl:text-[2.5rem]">
            The QC desk for Madhya Pradesh highway work.
          </h1>
          <ul className="mt-8 space-y-4 text-sm leading-6 text-blue-100/85">
            {points.map((point) => (
              <li key={point} className="flex gap-3">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md bg-white/10 text-sky-300 ring-1 ring-white/15">
                  <Check size={13} strokeWidth={3} />
                </span>
                {point}
              </li>
            ))}
          </ul>
        </div>
        <Link
          to="/"
          className="group relative inline-flex w-fit items-center gap-2 text-sm font-semibold text-white/90 transition-colors hover:text-white"
        >
          <ArrowLeft size={16} className="transition group-hover:-translate-x-0.5" />
          Back to the library
        </Link>
      </div>

      <div className="flex flex-col px-5 py-6 sm:px-10 lg:px-14">
        <div className="flex items-center justify-between lg:hidden">
          <Link to="/" aria-label="Infralyze home">
            <Logo className="h-11 w-11 rounded-xl" />
          </Link>
          <Link
            to="/"
            className="group inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition-colors hover:text-navy"
          >
            <ArrowLeft size={16} className="transition group-hover:-translate-x-0.5" />
            Back to the library
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md">
            <h2 className="text-2xl font-bold tracking-tight text-navy sm:text-[1.75rem]">{title}</h2>
            <p className="mt-1.5 text-sm leading-6 text-muted">{subtitle}</p>
            <div className="mt-8">{children}</div>
            <div className="mt-8 border-t border-line pt-5 text-center text-sm text-muted">{footer}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function LastUsedBadge() {
  return (
    <span className="rounded-full bg-brand/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand ring-1 ring-brand/20">
      Last used
    </span>
  );
}

export function AuthTabs({
  value,
  onChange,
  lastUsed,
}: {
  value: 'email' | 'phone';
  onChange: (value: 'email' | 'phone') => void;
  lastUsed?: 'email' | 'phone' | null;
}) {
  const toast = useToast();
  const tabs = [
    { id: 'email', label: 'Email' },
    { id: 'phone', label: 'WhatsApp OTP' },
  ] as const;
  return (
    <div className="mb-6 grid grid-cols-2 gap-1 rounded-xl border border-line bg-surface p-1 text-sm font-semibold">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          aria-pressed={value === tab.id}
          className={
            value === tab.id
              ? 'flex items-center justify-center gap-2 rounded-lg bg-white py-2 text-navy shadow-[0_1px_3px_rgba(15,23,42,0.12)] ring-1 ring-line'
              : 'flex items-center justify-center gap-2 rounded-lg py-2 text-muted transition-colors hover:text-navy'
          }
          onClick={() => {
            if (tab.id === 'phone') {
              toast('This service is currently unavailable', 'error');
              return;
            }
            onChange(tab.id);
          }}
        >
          {tab.label}
          {lastUsed === tab.id ? <LastUsedBadge /> : null}
        </button>
      ))}
    </div>
  );
}

export function AuthDivider() {
  return (
    <div className="my-6 flex items-center gap-3 text-xs font-medium text-muted">
      <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
    </div>
  );
}
