import { Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EmptyState, QueryState } from '@/components/ui/query-state';
import { useStandardMaterials } from '@/hooks/queries';
import { useAuth } from '@/hooks/use-auth';
import { usePageTitle } from '@/hooks/use-page-title';

function sortedMaterials<T extends { sort_order?: number; name: string }>(items: T[]): T[] {
  return [...items].sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.name.localeCompare(b.name),
  );
}

export function StandardMaterialsPage() {
  usePageTitle('Standard Materials');
  const [params] = useSearchParams();
  const qParam = params.get('q') ?? '';
  const [search, setSearch] = useState(qParam);

  useEffect(() => {
    setSearch(qParam);
  }, [qParam]);
  const { status } = useAuth();
  const query = useStandardMaterials(status !== 'loading', status === 'authenticated');

  const materials = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return sortedMaterials(query.data ?? []).filter(
      (item) => !needle || item.name.toLowerCase().includes(needle),
    );
  }, [query.data, search]);

  return (
    <div className="px-4 py-6 sm:px-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy">Standard Materials</h1>
          <p className="mt-1 text-sm text-muted">Standard materials used in quality-control tests.</p>
        </div>
        {query.data ? (
          <p className="text-sm font-medium text-muted" aria-live="polite">
            {materials.length === 1 ? '1 material' : `${materials.length} materials`}
          </p>
        ) : null}
      </div>

      <label className="relative mt-4 block max-w-md">
        <Search
          size={16}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
        />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search standard materials"
          className="h-10 w-full rounded-md border border-line bg-white pl-9 pr-3 text-sm outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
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
            <ol className="overflow-hidden rounded-xl border border-line bg-white shadow-sm">
              {materials.map((item, index) => (
                <li
                  key={item.id}
                  className="flex items-center gap-3 border-t border-line px-4 py-3 first:border-t-0"
                >
                  <span className="w-8 shrink-0 text-sm font-semibold text-muted">{index + 1}</span>
                  <span className="text-sm font-semibold text-navy">{item.name}</span>
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState
              title={search.trim() ? 'No matching materials' : 'No standard materials yet'}
              body={
                search.trim()
                  ? 'Try a different material name.'
                  : 'Standard materials will appear here once they are added.'
              }
            />
          )}
        </QueryState>
      </div>
    </div>
  );
}
