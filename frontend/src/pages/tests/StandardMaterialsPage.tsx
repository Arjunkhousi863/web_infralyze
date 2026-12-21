import { Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LoginRequiredDialog } from '@/components/auth/login-required-dialog';
import { EmptyState, QueryState } from '@/components/ui/query-state';
import { useStandardMaterials } from '@/hooks/queries';
import { useAuth } from '@/hooks/use-auth';
import { useLoginRequired } from '@/hooks/use-login-required';
import { usePageTitle } from '@/hooks/use-page-title';
import { cn } from '@/lib/cn';
import { labTypeLabel } from '@/lib/lab';
import type { LabType } from '@/types/content';

const labTypeOptions: Array<{ value: 'all' | LabType; label: string }> = [
  { value: 'all', label: 'All types' },
  { value: 'government', label: 'Government' },
  { value: 'private', label: 'Private' },
];

function sortedMaterials<T extends { sort_order?: number; name: string }>(items: T[]): T[] {
  return [...items].sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.name.localeCompare(b.name),
  );
}

export function StandardMaterialsPage() {
  usePageTitle('Construction Materials');
  const [params] = useSearchParams();
  const qParam = params.get('q') ?? '';
  const [search, setSearch] = useState(qParam);
  const [labType, setLabType] = useState<'all' | LabType>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    setSearch(qParam);
  }, [qParam]);
  const { status } = useAuth();
  const signedIn = status === 'authenticated';
  const { loginOpen, loginNext, requireLogin, closeLogin } = useLoginRequired();
  const query = useStandardMaterials(status !== 'loading', signedIn, labType);

  const materials = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return sortedMaterials(query.data ?? []).filter((item) => {
      if (labType !== 'all' && item.lab_type?.toLowerCase() !== labType) return false;
      return !needle || item.name.toLowerCase().includes(needle);
    });
  }, [query.data, search, labType]);

  const filtered = Boolean(search.trim()) || labType !== 'all';

  function openMaterial(id: string, name: string) {
    if (!requireLogin(`/standard-materials?q=${encodeURIComponent(name)}`)) return;
    setSelectedId(id);
  }

  return (
    <div className="px-4 py-6 sm:px-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy">Construction Materials</h1>
          <p className="mt-1 text-sm text-muted">
            Construction materials used in quality-control tests.
          </p>
        </div>
        {query.data ? (
          <p className="text-sm font-medium text-muted" aria-live="polite">
            {materials.length === 1 ? '1 material' : `${materials.length} materials`}
            {filtered ? ` of ${query.data.length}` : ''}
          </p>
        ) : null}
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative block w-full max-w-md">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search construction materials"
            aria-label="Search construction materials"
            className="h-10 w-full rounded-md border border-line bg-white pl-9 pr-3 text-sm outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
          />
        </label>
        <select
          aria-label="Lab type"
          value={labType}
          onChange={(event) => setLabType(event.target.value as 'all' | LabType)}
          className="h-10 w-full rounded-md border border-line bg-white px-3 text-sm text-ink outline-none focus:border-brand focus:ring-4 focus:ring-brand/15 sm:w-48"
        >
          {labTypeOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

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
                <li key={item.id} className="border-t border-line first:border-t-0">
                  <button
                    type="button"
                    className={cn(
                      'flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50',
                      selectedId === item.id && 'bg-blue-50',
                    )}
                    onClick={() => openMaterial(item.id, item.name)}
                  >
                    <span className="w-8 shrink-0 text-sm font-semibold text-muted">{index + 1}</span>
                    <span className="min-w-0 flex-1 text-sm font-semibold text-navy">{item.name}</span>
                    {item.lab_type ? (
                      <span
                        className={cn(
                          'shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold',
                          item.lab_type.toLowerCase() === 'government'
                            ? 'bg-sky-50 text-sky-800'
                            : 'bg-amber-50 text-amber-800',
                        )}
                      >
                        {labTypeLabel(item.lab_type.toLowerCase())}
                      </span>
                    ) : null}
                  </button>
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState
              title={
                filtered
                  ? 'No matching materials'
                  : 'No construction materials yet'
              }
              body={
                filtered
                  ? 'Try a different material name or lab type.'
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
