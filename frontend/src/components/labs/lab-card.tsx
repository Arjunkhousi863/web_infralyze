import { MapPin } from 'lucide-react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import { labTypeLabel, safeHttpUrl, safeMediaUrl, telHref, websiteHref } from '@/lib/lab';
import type { Lab } from '@/types/content';

export function LabCard({
  lab,
  linkTitle = true,
  compact = false,
  onEdit,
  onDelete,
}: {
  lab: Lab;
  linkTitle?: boolean;
  compact?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  const title = linkTitle ? (
    <Link to={`/labs/${lab.id}`} className="hover:text-brand">
      {lab.name}
    </Link>
  ) : (
    lab.name
  );
  const logo = safeMediaUrl(lab.logo_url);
  const mapUrl = safeHttpUrl(lab.map_url);
  const site = websiteHref(lab.website);
  const government = lab.lab_type?.toLowerCase() === 'government';

  return (
    <article
      className={
        compact
          ? 'flex h-full flex-col overflow-hidden rounded-xl border border-line bg-white shadow-sm transition hover:border-brand/30 hover:shadow-md'
          : 'overflow-hidden rounded-3xl border border-line bg-white shadow-sm'
      }
    >
      <LabLogo
        src={logo}
        name={lab.name}
        compact={compact}
        href={linkTitle ? `/labs/${lab.id}` : undefined}
      />

      <div className={compact ? 'flex flex-1 flex-col p-4' : 'p-5 sm:p-6'}>
        <div className="flex items-start justify-between gap-3">
          <h2
            className={
              compact
                ? 'min-w-0 break-words text-base font-bold leading-snug text-navy'
                : 'min-w-0 break-words text-2xl font-extrabold leading-tight text-navy'
            }
          >
            {title}
          </h2>
          <span
            className={cn(
              'inline-flex shrink-0 items-center rounded-full font-bold',
              compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs',
              government ? 'bg-sky-50 text-sky-800' : 'bg-amber-50 text-amber-800',
            )}
          >
            {labTypeLabel(lab.lab_type)}
          </span>
        </div>

        {lab.description?.trim() ? (
          <Description text={lab.description.trim()} compact={compact} />
        ) : null}

        <dl className={compact ? 'mt-3 space-y-2 text-xs' : 'mt-5 space-y-3.5 text-sm'}>
          <Row label="Contact person" value={lab.contact_person?.trim() || '—'} />
          <Row
            label="Mobile"
            value={
              lab.contact_mobile?.trim() ? (
                <a href={telHref(lab.contact_mobile)} className="font-semibold text-brand">
                  {lab.contact_mobile}
                </a>
              ) : (
                '—'
              )
            }
          />
          <Row label="Address" value={lab.address?.trim() || '—'} />
          <Row
            label="Location"
            value={
              mapUrl ? (
                <a
                  href={mapUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 font-semibold text-brand"
                >
                  <MapPin size={compact ? 14 : 16} />
                  View on Google Maps
                </a>
              ) : (
                '—'
              )
            }
          />
          <Row
            label="Email"
            value={
              lab.email?.trim() ? (
                <a href={`mailto:${lab.email.trim()}`} className="break-all font-semibold text-brand">
                  {lab.email.trim()}
                </a>
              ) : (
                '—'
              )
            }
          />
          {site ? (
            <Row
              label="Website"
              value={
                <a
                  href={site}
                  target="_blank"
                  rel="noreferrer"
                  className="break-all font-semibold text-brand"
                >
                  {lab.website?.trim()}
                </a>
              }
            />
          ) : null}
        </dl>

        {onEdit || onDelete ? (
          <div className="mt-6 flex justify-end gap-2">
            {onEdit ? (
              <Button type="button" size="sm" variant="secondary" onClick={onEdit}>
                Edit
              </Button>
            ) : null}
            {onDelete ? (
              <Button type="button" size="sm" variant="dangerOutline" onClick={onDelete}>
                Delete
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
    </article>
  );
}

function LabLogo({
  src,
  name,
  compact,
  href,
}: {
  src: string | null;
  name: string;
  compact: boolean;
  href?: string;
}) {
  const [failed, setFailed] = useState(false);
  const image =
    src && !failed ? (
      <img
        src={src}
        alt={`${name} logo`}
        loading="lazy"
        onError={() => setFailed(true)}
        className={compact ? 'h-full w-full object-contain p-3' : 'h-full w-full object-cover'}
      />
    ) : (
      <div className="grid h-full place-items-center text-sm font-semibold text-muted">No logo</div>
    );

  return (
    <div className={compact ? 'aspect-[16/10] bg-slate-50' : 'aspect-[16/10] bg-slate-100'}>
      {href ? (
        <Link to={href} className="block h-full" aria-label={`View ${name}`} tabIndex={-1}>
          {image}
        </Link>
      ) : (
        image
      )}
    </div>
  );
}

function Description({ text, compact }: { text: string; compact: boolean }) {
  const [open, setOpen] = useState(false);
  const long = compact && text.length > 180;

  return (
    <div className={compact ? 'mt-2' : 'mt-3'}>
      <p
        className={cn(
          compact ? 'text-xs leading-5 text-slate-600' : 'text-sm leading-7 text-ink/90',
          long && !open && 'line-clamp-4',
        )}
      >
        {text}
      </p>
      {long ? (
        <button
          type="button"
          className="mt-1 text-xs font-semibold text-brand hover:underline"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? 'Show less' : 'Show more'}
        </button>
      ) : null}
    </div>
  );
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="grid grid-cols-[6.25rem_1fr] items-start gap-3 sm:grid-cols-[7.25rem_1fr]">
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0 break-words font-medium text-ink">{value}</dd>
    </div>
  );
}
