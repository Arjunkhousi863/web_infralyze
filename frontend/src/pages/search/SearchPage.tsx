import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { Container, PageHeader } from '@/components/layout/page';
import { Badge } from '@/components/ui/badge';
import { LockedContentDialog, LockedMark, useLockedPrompt } from '@/components/billing/locked-content';
import { EmptyState, QueryState } from '@/components/ui/query-state';
import { useAuth } from '@/hooks/use-auth';
import { usePageTitle } from '@/hooks/use-page-title';
import { usePermissions } from '@/hooks/use-permissions';
import { ADMIN_DESK_PERMS, PERM } from '@/lib/permissions';
import { isStaff } from '@/lib/roles';
import { globalKindLabel, searchSite } from '@/services/global-search';

export function SearchPage() {
  usePageTitle('Search');
  const [params] = useSearchParams();
  const q = params.get('q') ?? '';
  const { user, status } = useAuth();
  const signedIn = status === 'authenticated';
  const { can, canAny } = usePermissions();
  const admin = canAny(ADMIN_DESK_PERMS);
  const staff = (signedIn && isStaff(user?.role)) || can(PERM.testsAccess);
  const locked = useLockedPrompt();
  const query = useQuery({
    queryKey: ['global-search', q, signedIn, admin, staff],
    queryFn: () => searchSite(q, { signedIn, admin, staff }),
    enabled: q.trim().length >= 2 && status !== 'loading',
  });

  return (
    <>
      <PageHeader
        eyebrow="Search"
        title={q ? `Results for “${q}”` : 'Search the site'}
        subtitle="Sections, SOR chapters and items, circulars, labs, and materials. Two characters minimum."
      />
      <Container className="py-10">
        {q.trim().length < 2 ? (
          <EmptyState
            title="Type a little more"
            body="Use the search in the header. A section name such as labs opens that section, and a matching name opens the page that contains it."
          />
        ) : (
          <QueryState
            isLoading={query.isLoading || status === 'loading'}
            isError={query.isError}
            error={query.error}
            onRetry={() => void query.refetch()}
          >
            {query.data?.length === 0 ? (
              <EmptyState
                title="No matches"
                body="Nothing on the site matched that search. Try a section name, a lab, a test, or an item code."
              />
            ) : (
              <ul className="space-y-3">
                {query.data?.map((hit) => (
                  <li key={`${hit.kind}-${hit.id}`}>
                    {hit.locked ? (
                      <button
                        type="button"
                        className="block w-full cursor-pointer rounded-2xl border border-line bg-white p-5 text-left hover:border-brand/40 hover:bg-slate-50/70"
                        onClick={() =>
                          locked.showLocked({
                            title: hit.title,
                            section: hit.section || 'sors',
                            plans: hit.plans ?? [],
                          })
                        }
                      >
                        <span className="inline-flex items-center gap-2">
                          <Badge tone="brand">{globalKindLabel(hit.kind)}</Badge>
                          <LockedMark />
                        </span>
                        <h2 className="mt-2 text-lg font-extrabold text-navy">{hit.title}</h2>
                        <p className="mt-1 text-sm text-muted">{hit.subtitle}</p>
                      </button>
                    ) : (
                      <Link
                        to={hit.href}
                        className="block cursor-pointer rounded-2xl border border-line bg-white p-5 hover:border-brand/40 hover:bg-slate-50/70"
                      >
                        <Badge tone="brand">{globalKindLabel(hit.kind)}</Badge>
                        <h2 className="mt-2 text-lg font-extrabold text-navy">{hit.title}</h2>
                        <p className="mt-1 text-sm text-muted">{hit.subtitle}</p>
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </QueryState>
        )}
      </Container>
      <LockedContentDialog prompt={locked.prompt} onClose={locked.closeLocked} />
    </>
  );
}
