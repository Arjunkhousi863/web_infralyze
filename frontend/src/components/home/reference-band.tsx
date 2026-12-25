import { ExternalLink } from 'lucide-react';
import { HomeContainer } from '@/components/home/section';
import { externalLinks } from '@/config/site';
import type { ImportantLink, Notice } from '@/types/content';

export function ReferenceBand({
  notices,
  links,
}: {
  notices: Notice[];
  links: ImportantLink[];
}) {
  const displayLinks =
    links.length > 0
      ? links
      : [{ id: 'fallback-mppwd', name: 'mppwd.gov.in', url: externalLinks.mpPwd }];

  return (
    <section className="pb-16 sm:pb-20">
      <HomeContainer>
        <div className="relative overflow-hidden rounded-2xl bg-navy px-6 py-10 text-white sm:px-10 sm:py-12 lg:px-12">
          <div
            aria-hidden="true"
            className="bg-grid-dark pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_right,black,transparent_80%)]"
          />
          <div className="relative grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
            <div>
              <p className="text-sm font-semibold text-sky-300">Important links</p>
              <h2 className="mt-2 text-xl font-bold tracking-tight sm:text-2xl">
                Keep the official source one click away
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100/80">
                Infralyze is the desk copy. Official publishers remain the source of the schedule
                and the circulars.
              </p>
              <ul className="mt-7 flex flex-wrap gap-3">
                {displayLinks.map((link) => (
                  <li key={link.id}>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-navy transition hover:bg-sky-50"
                    >
                      {link.name} <ExternalLink size={15} />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            {notices.length ? (
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-5 sm:p-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-100/60">
                  Notices
                </p>
                <ul className="mt-4 space-y-5">
                  {notices.map((notice) => (
                    <li key={notice.id} className="border-l-2 border-sky-400/60 pl-4">
                      <p className="font-semibold">{notice.title}</p>
                      <p className="mt-1 text-sm leading-6 text-blue-100/75">{notice.body}</p>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      </HomeContainer>
    </section>
  );
}
