import { Lock } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { labTypeLabel, safeMediaUrl } from '@/lib/lab';
import type { Lab } from '@/types/content';

export function LabPreviewCard({
  lab,
  locked = false,
  onView,
}: {
  lab: Lab;
  locked?: boolean;
  onView: () => void;
}) {
  const logo = safeMediaUrl(lab.logo_url);
  const government = lab.lab_type?.toLowerCase() === 'government';
  const description = locked ? '' : lab.description?.trim() || 'Testing laboratory.';

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition duration-200 hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-[0_16px_40px_-24px_rgba(29,78,216,0.45)]">
      <button
        type="button"
        className="block w-full text-left"
        onClick={onView}
        aria-label={locked ? `Locked. Buy a plan to view ${lab.name}` : `View all details for ${lab.name}`}
      >
        <LabPreviewImage src={logo} name={lab.name} />
        <div className="flex flex-1 flex-col p-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <h2 className="min-w-0 break-words text-base font-bold leading-snug text-navy">
              {locked ? <Lock size={14} className="mr-1 inline" /> : null}
              {lab.name}
            </h2>
            <span
              className={cn(
                'inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-bold',
                government ? 'bg-sky-50 text-sky-800' : 'bg-amber-50 text-amber-800',
              )}
            >
              {labTypeLabel(lab.lab_type)}
            </span>
          </div>
          {description ? (
            <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-600">{description}</p>
          ) : null}
        </div>
      </button>
      <div className="mt-auto px-4 pb-4">
        <button
          type="button"
          className={cn(
            'inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition-colors',
            locked
              ? 'border border-line bg-slate-50 text-navy hover:bg-slate-100'
              : 'bg-brand text-white hover:bg-brand-dark',
          )}
          onClick={onView}
        >
          {locked ? <Lock size={14} /> : null}
          {locked ? 'Buy' : 'View all'}
        </button>
      </div>
    </article>
  );
}

export function LabPreviewSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white">
      <div className="aspect-[16/10] animate-pulse bg-slate-100" />
      <div className="space-y-2 p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
          <div className="h-4 w-14 animate-pulse rounded-full bg-slate-100" />
        </div>
        <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
        <div className="h-3 w-5/6 animate-pulse rounded bg-slate-100" />
        <div className="mt-2 h-9 w-full animate-pulse rounded-md bg-slate-100" />
      </div>
    </div>
  );
}

function LabPreviewImage({ src, name }: { src: string | null; name: string }) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="aspect-[16/10] bg-slate-50">
      {src && !failed ? (
        <img
          src={src}
          alt={`${name} photo`}
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="grid h-full place-items-center text-sm font-semibold text-muted">No image</div>
      )}
    </div>
  );
}
