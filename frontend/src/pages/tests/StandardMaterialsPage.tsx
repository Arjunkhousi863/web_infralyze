import { ChevronRight, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { LoginRequiredDialog } from '@/components/auth/login-required-dialog';
import { PageTitle } from '@/components/layout/page';
import { EmptyState, QueryState } from '@/components/ui/query-state';
import { useStandardMaterials } from '@/hooks/queries';
import { useAuth } from '@/hooks/use-auth';
import { useLoginRequired } from '@/hooks/use-login-required';
import { usePageTitle } from '@/hooks/use-page-title';

function sortedMaterials<T extends { sort_order?: number; name: string }>(items: T[]): T[] {
  return [...items].sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.name.localeCompare(b.name),
  );
}

export function StandardMaterialsPage() {
  usePageTitle('Construction Materials');
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const qParam = params.get('q') ?? '';
  const [search, setSearch] = useState(qParam);

  useEffect(() => {
    setSearch(qParam);
  }, [qParam]);
  const { status } = useAuth();
  const signedIn = status === 'authenticated';
  const { loginOpen, loginNext, requireLogin, closeLogin } = useLoginRequired();
  const query = useStandardMaterials(status !== 'loading', signedIn);

  const materials = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return sortedMaterials(query.data ?? []).filter(
      (item) => !needle || item.name.toLowerCase().includes(needle),
    );
  }, [query.data, search]);

  function openMaterial(id: string) {
    const href = `/standard-materials/${id}`;
    if (!requireLogin(href)) return;
    navigate(href);
  }

  return (
    <div className="site-container py-8 sm:py-10">
      <PageTitle
        title="Construction Materials"
        subtitle="Construction materials used in quality-control tests."
        actions={
          query.data ? (
            <p
              className="rounded-full bg-white px-3 py-1 text-sm font-medium text-muted ring-1 ring-line"
              aria-live="polite"
            >
              {materials.length === 1 ? '1 material' : `${materials.length} materials`}
            </p>
          ) : null
        }
      />

      <label className="relative mt-6 block max-w-md">
        <Search
          size={16}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
        />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search construction materials"
          aria-label="Search construction materials"
          className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none transition hover:border-slate-300 focus:border-brand focus:ring-4 focus:ring-brand/15"
        />
      </label>

      <div className="mt-5">
        <QueryState
          isLoading={status === 'loading' || query.isPending}
          isError={query.isError}
          error={query.error}
          onRetry={() => void query.refetch()}
        >
          {materials.length ? (
            <ol className="overflow-hidden rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              {materials.map((item, index) => (
                <li key={item.id} className="border-t border-line first:border-t-0">
                  <button
                    type="button"
                    className="group flex w-full items-center gap-4 px-5 py-3.5 text-left transition-colors hover:bg-blue-50/50"
                    onClick={() => openMaterial(item.id)}
                  >
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-surface text-xs font-semibold text-muted ring-1 ring-line">
                      {index + 1}
                    </span>
                    <span className="flex-1 text-sm font-semibold text-navy">{item.name}</span>
                    <ChevronRight
                      size={16}
                      className="shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand"
                    />
                  </button>
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState
              title={search.trim() ? 'No matching materials' : 'No construction materials yet'}
              body={
                search.trim()
                  ? 'Try a different material name.'
                  : 'Construction materials will appear here once they are added.'
              }
            />
          )}
        </QueryState>
      </div>
      <LoginRequiredDialog open={loginOpen} next={loginNext} onClose={closeLogin} />
    </div>
  );
}
