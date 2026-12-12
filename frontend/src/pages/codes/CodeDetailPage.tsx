import { useParams } from 'react-router-dom';
import { Breadcrumbs, Container, PageHeader } from '@/components/layout/page';
import { QueryState } from '@/components/ui/query-state';
import { useCode } from '@/hooks/queries';
import { usePageTitle } from '@/hooks/use-page-title';

export function CodeDetailPage() {
  const { slug = '' } = useParams();
  const query = useCode(slug);
  usePageTitle(query.data?.title ?? 'Code');
  const code = query.data;
  return (
    <>
      <PageHeader
        eyebrow={code?.family}
        title={code ? `${code.code} — ${code.title}` : 'Code'}
        subtitle={code?.summary}
      />
      <Container className="py-10">
        <QueryState
          isLoading={query.isLoading}
          isError={query.isError}
          error={query.error}
          onRetry={() => void query.refetch()}
        >
          {code ? (
            <>
              <Breadcrumbs items={[{ label: 'Codes', to: '/codes' }, { label: code.code }]} />
              <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
                <article className="rounded-3xl border border-line bg-white p-6 text-sm leading-7">
                  {code.body}
                </article>
                <ul className="space-y-3">
                  {code.key_points.map((point) => (
                    <li
                      key={point}
                      className="rounded-2xl border border-line bg-white p-4 text-sm leading-6"
                    >
                      {point}
                    </li>
                  ))}
                </ul>
              </div>
            </>
          ) : null}
        </QueryState>
      </Container>
    </>
  );
}
