import { MapPin } from 'lucide-react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { labTypeLabel, safeHttpUrl, safeMediaUrl, telHref, websiteHref } from '@/lib/lab';
import type { Lab } from '@/types/content';

export function LabDetailView({ lab }: { lab: Lab }) {
  const logo = safeMediaUrl(lab.logo_url);
  const mapUrl = safeHttpUrl(lab.map_url);
  const site = websiteHref(lab.website);
  const government = lab.lab_type?.toLowerCase() === 'government';

  return (
    <article className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
      <div className="grid lg:grid-cols-2 lg:min-h-[calc(100dvh-11rem)]">
        <LabDetailImage src={logo} name={lab.name} />
        <div className="flex flex-col p-5 sm:p-7 lg:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h1 className="min-w-0 break-words text-2xl font-extrabold leading-tight text-navy sm:text-3xl">
              {lab.name}
            </h1>
            <span
              className={cn(
                'inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-bold',
                government ? 'bg-sky-50 text-sky-800' : 'bg-amber-50 text-amber-800',
              )}
            >
              {labTypeLabel(lab.lab_type)}
            </span>
          </div>

          {lab.description?.trim() ? (
            <p className="mt-4 text-sm leading-7 text-ink/90 sm:text-[15px]">{lab.description.trim()}</p>
          ) : null}

          <dl className="mt-6 space-y-3.5 text-sm">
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
                    <MapPin size={16} />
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
        </div>
      </div>
    </article>
  );
}

function LabDetailImage({ src, name }: { src: string | null; name: string }) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="relative min-h-[16rem] bg-slate-100 sm:min-h-[22rem] lg:min-h-full">
      {src && !failed ? (
        <img
          src={src}
          alt={`${name} photo`}
          onError={() => setFailed(true)}
          className="h-full w-full object-cover lg:absolute lg:inset-0"
        />
      ) : (
        <div className="grid h-full min-h-[16rem] place-items-center text-sm font-semibold text-muted">
          No image
        </div>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="grid grid-cols-[7.25rem_1fr] items-start gap-3 sm:grid-cols-[8.5rem_1fr]">
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0 break-words font-medium text-ink">{value}</dd>
    </div>
  );
}
