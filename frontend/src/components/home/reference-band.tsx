import { ExternalLink } from 'lucide-react';
import { Container } from '@/components/layout/page';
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
    <section className="pb-20">
      <Container wide>
        <div className="overflow-hidden rounded-[2rem] bg-gradient-to-r from-navy via-blue-900 to-cyan-800 px-6 py-10 text-white sm:px-10">
          <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-sky-200">
                Important links
              </p>
              <h2 className="mt-2 text-3xl font-extrabold">
                Keep the official source one click away
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100">
                Infralyze is the desk copy. Official publishers remain the source of the schedule
                and the circulars.
              </p>
              <ul className="mt-6 flex flex-wrap gap-3">
                {displayLinks.map((link) => (
                  <li key={link.id}>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold text-navy"
                    >
                      {link.name} <ExternalLink size={16} />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            {notices.length ? (
              <ul className="space-y-3">
                {notices.map((notice) => (
                  <li key={notice.id} className="rounded-2xl bg-white/10 p-4">
                    <p className="font-bold">{notice.title}</p>
                    <p className="mt-1 text-sm leading-6 text-blue-100">{notice.body}</p>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
      </Container>
    </section>
  );
}
