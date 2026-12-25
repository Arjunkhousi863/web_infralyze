import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Container, PageHeader } from '@/components/layout/page';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState, QueryState } from '@/components/ui/query-state';
import { useCodes } from '@/hooks/queries';
import { usePageTitle } from '@/hooks/use-page-title';
import { cn } from '@/lib/cn';

const families = ['', 'MoRTH', 'IRC', 'IS', 'ASTM', 'BS'];

export function CodesPage() {
  usePageTitle('Codes & standards');
  const [draft, setDraft] = useState('');
  const [q, setQ] = useState('');
  const [family, setFamily] = useState('');
  const query = useCodes(q, family);
  return (
    <>
      <PageHeader
        eyebrow="Codes & standards"
        title="The key points, already summarised"
        subtitle="IRC, IS/BIS, MoRTH, ASTM, and BS notes you can scan on site. The official publication still governs."
      />
      <Container className="py-10">
        <form
          className="mb-4 flex flex-col gap-3 sm:flex-row"
          onSubmit={(event) => {
            event.preventDefault();
            setQ(draft.trim());
          }}
        >
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Search a code or subject"
            className="h-11 flex-1 rounded-xl border border-line bg-white px-3 text-sm"
          />
          <Button type="submit">Search</Button>
        </form>
        <div className="mb-6 flex flex-wrap gap-2">
          {families.map((item) => (
            <button
              key={item || 'all'}
              type="button"
              onClick={() => setFamily(item)}
              className={cn(
                'rounded-full px-3 py-1.5 text-sm font-bold',
                family === item ? 'bg-navy text-white' : 'bg-white ring-1 ring-line',
              )}
            >
              {item || 'All'}
            </button>
          ))}
        </div>
        <QueryState
          isLoading={query.isLoading}
          isError={query.isError}
          error={query.error}
          onRetry={() => void query.refetch()}
        >
          {query.data?.length === 0 ? (
            <EmptyState title="No codes" body="Nothing matched that family or search." />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {query.data?.map((code) => (
                <Link
                  key={code.slug}
                  to={`/codes/${code.slug}`}
                  className="rounded-2xl border border-line bg-white p-5 shadow-sm"
                >
                  <Badge tone="brand">{code.family}</Badge>
                  <h2 className="mt-3 text-lg font-extrabold text-navy">
                    {code.code} — {code.title}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-muted">{code.summary}</p>
                </Link>
              ))}
            </div>
          )}
        </QueryState>
      </Container>
    </>
  );
}
