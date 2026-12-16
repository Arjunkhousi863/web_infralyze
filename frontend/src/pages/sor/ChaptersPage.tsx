import { Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Breadcrumbs, Container, PageHeader } from '@/components/layout/page';
import { EmptyState, QueryState } from '@/components/ui/query-state';
import { InlineRichText } from '@/components/ui/rich-text';
import { useChapters, useProjectCategories } from '@/hooks/queries';
import { useAuth } from '@/hooks/use-auth';
import { usePageTitle } from '@/hooks/use-page-title';
import { isAdmin } from '@/lib/roles';

function formatAddedDate(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function ChaptersPage() {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const { user, status } = useAuth();
  const signedIn = status === 'authenticated';
  const admin = signedIn && isAdmin(user?.role);
  const categories = useProjectCategories();
  const category = categories.data?.find((item) => item.slug === slug);
  const chapters = useChapters(
    signedIn && Boolean(category) && !category?.coming_soon,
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
      return [chapter.chapter_number, chapter.title, chapter.description ?? '']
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

        {status === 'loading' || categories.isLoading || !category ? (
          <p className="text-sm font-semibold text-muted">Loading chapters…</p>
        ) : category.coming_soon ? (
          <EmptyState
            title="Coming soon"
            body="Chapters for this schedule will appear here once it is published."
          />
        ) : !signedIn ? (
          <div className="rounded-xl border border-line bg-white px-6 py-12 text-center shadow-sm">
            <h2 className="text-lg font-bold text-navy">Log in to see chapters</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
              Sign in first to view the chapters in this schedule.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <Link
                to={`/login?next=${encodeURIComponent(`/sors/${slug}`)}`}
                className="inline-flex h-9 items-center rounded-md bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="inline-flex h-9 items-center rounded-md border border-line bg-white px-4 text-sm font-semibold text-ink hover:bg-slate-50"
              >
                Sign up
              </Link>
            </div>
          </div>
        ) : (
          <QueryState
            isLoading={chapters.isLoading}
            isError={chapters.isError}
            error={chapters.error}
            onRetry={() => void chapters.refetch()}
          >
            {admin && category ? (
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
                  <table className="w-full min-w-[40rem] text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wide text-muted">
                      <tr>
                        <th className="whitespace-nowrap px-4 py-3">Chapter no.</th>
                        <th className="px-4 py-3">Chapter name</th>
                        <th className="px-4 py-3">Description</th>
                        <th className="whitespace-nowrap px-4 py-3">Date added</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((chapter) => (
                        <tr
                          key={chapter.id}
                          className="cursor-pointer border-t border-line align-top hover:bg-slate-50"
                          onClick={() => navigate(`/sors/${slug}/chapters/${chapter.id}`)}
                        >
                          <td className="whitespace-nowrap px-4 py-3 font-semibold text-ink">
                            {chapter.chapter_number}
                          </td>
                          <td className="px-4 py-3 font-medium text-brand">{chapter.title}</td>
                          <td className="max-w-sm px-4 py-3 text-muted">
                            <InlineRichText value={chapter.description} />
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-muted">
                            {formatAddedDate(chapter.created_at)}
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
                        ? 'Try another chapter number, title, or description.'
                        : 'Chapters will appear here once they are added.'
                    }
                  />
                </div>
              )}
            </section>
          </QueryState>
        )}
      </Container>
    </>
  );
}
