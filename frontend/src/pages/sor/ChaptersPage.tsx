import { Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PlanAccessGate, SectionLockNote } from '@/components/billing/plan-access-gate';
import {
  LockedBuyButton,
  LockedContentDialog,
  LockedMark,
  useLockedPrompt,
} from '@/components/billing/locked-content';
import { Breadcrumbs, Container, PageHeader } from '@/components/layout/page';
import { EmptyState, QueryState } from '@/components/ui/query-state';
import { useChapters, useProjectCategories } from '@/hooks/queries';
import { useAuth } from '@/hooks/use-auth';
import { usePermissions } from '@/hooks/use-permissions';
import { usePlanAccess } from '@/hooks/use-plan-access';
import { usePageTitle } from '@/hooks/use-page-title';
import { CHAPTER_WRITE_PERMS, PERM } from '@/lib/permissions';

export function ChaptersPage() {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const { status } = useAuth();
  const { can, canAny } = usePermissions();
  const planAccess = usePlanAccess();
  const locked = useLockedPrompt();
  const canManageChapters = canAny(CHAPTER_WRITE_PERMS);
  const showDescription = can(PERM.chaptersSeeDescription);
  const categories = useProjectCategories();
  const category = categories.data?.find((item) => item.slug === slug);
  const chapters = useChapters(
    status !== 'loading' && Boolean(category) && !category?.coming_soon,
    false,
    category?.id ?? '',
  );
  const [search, setSearch] = useState('');
  const title = category?.name ?? 'Chapters';
  usePageTitle(category ? title : 'SORs');

  useEffect(() => {
    if (categories.isLoading || categories.isError) return;
    if (!category) navigate('/sors', { replace: true });
  }, [categories.isLoading, categories.isError, category, navigate]);

  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return (chapters.data ?? []).filter((chapter) => {
      if (!needle) return true;
      return [chapter.chapter_number, chapter.title]
        .join(' ')
        .toLowerCase()
        .includes(needle);
    });
  }, [chapters.data, search]);

  return (
    <>
      <PageHeader
        title={title}
        subtitle="Chapters for this schedule of rates."
      />
      <Container className="py-8">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: title }]} />
        {planAccess.isSectionLocked('chapters') || planAccess.isSectionLocked('sors') ? (
          <SectionLockNote section={planAccess.isSectionLocked('sors') ? 'sors' : 'chapters'} />
        ) : null}

        {status === 'loading' || categories.isLoading || !category ? (
          <p className="text-sm font-semibold text-muted">Loading chapters…</p>
        ) : category.coming_soon ? (
          <EmptyState
            title="Coming soon"
            body="Chapters for this schedule will appear here once it is published."
          />
        ) : category.locked ? (
          <PlanAccessGate
            detail={{
              code: 'PLAN_REQUIRED',
              message: 'Buy a plan to access this content.',
              section: 'sors',
              resource_id: category.id,
              login_required: status !== 'authenticated',
              plans: category.plans ?? [],
            }}
          />
        ) : (
          <QueryState
            isLoading={chapters.isLoading}
            isError={chapters.isError}
            error={chapters.error}
            onRetry={() => void chapters.refetch()}
          >
            {canManageChapters && category ? (
              <p className="mb-3 text-sm">
                <Link
                  to={`/admin/chapters/${category.id}`}
                  className="font-semibold text-brand hover:underline"
                >
                  Manage chapters
                </Link>
              </p>
            ) : null}

            <section className="overflow-hidden rounded-xl border border-line bg-white shadow-sm">
              <div className="flex flex-col gap-3 border-b border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-sm font-bold text-navy">All chapters</h2>
                <label className="relative block w-full sm:max-w-xs">
                  <Search
                    size={14}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                  />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search by chapter number, title..."
                    aria-label="Search chapters"
                    className="h-9 w-full rounded-md border border-line bg-white py-2 pl-8 pr-3 text-sm outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
                  />
                </label>
              </div>

              {rows.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wide text-muted">
                      <tr>
                        <th className="whitespace-nowrap px-4 py-3">Chapter no.</th>
                        <th className="px-4 py-3">Chapter name</th>
                        {showDescription ? <th className="px-4 py-3">Description</th> : null}
                        <th className="px-4 py-3 text-right">Access</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((chapter) => (
                        <tr
                          key={chapter.id}
                          className="cursor-pointer border-t border-line align-top hover:bg-slate-50"
                          onClick={() => {
                            if (chapter.locked) {
                              locked.showLocked({
                                title: `${chapter.chapter_number} ${chapter.title}`,
                                section: 'chapters',
                                plans: chapter.plans ?? [],
                              });
                              return;
                            }
                            navigate(`/sors/${slug}/chapters/${chapter.id}`);
                          }}
                        >
                          <td className="whitespace-nowrap px-4 py-3 font-semibold text-ink">
                            {chapter.chapter_number}
                          </td>
                          <td className="px-4 py-3 font-medium text-brand">
                            <span className="inline-flex items-center gap-2">
                              {chapter.title}
                              {chapter.locked ? <LockedMark /> : null}
                            </span>
                          </td>
                          {showDescription ? (
                            <td className="px-4 py-3 text-muted">
                              {chapter.locked ? '—' : chapter.description?.trim() || '—'}
                            </td>
                          ) : null}
                          <td className="px-4 py-3 text-right" onClick={(event) => event.stopPropagation()}>
                            {chapter.locked ? (
                              <LockedBuyButton
                                title={`${chapter.chapter_number} ${chapter.title}`}
                                section="chapters"
                                plans={chapter.plans ?? []}
                                onOpen={locked.showLocked}
                              />
                            ) : null}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="px-4 py-12">
                  <EmptyState
                    title={search.trim() ? 'No chapters match' : 'No chapters yet'}
                    body={
                      search.trim()
                        ? 'Try another chapter number or title.'
                        : 'Chapters will appear here once they are added.'
                    }
                  />
                </div>
              )}
            </section>
          </QueryState>
        )}
      </Container>
      <LockedContentDialog prompt={locked.prompt} onClose={locked.closeLocked} />
    </>
  );
}
