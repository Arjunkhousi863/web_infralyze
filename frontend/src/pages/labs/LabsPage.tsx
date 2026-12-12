import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LabCard } from '@/components/labs/lab-card';
import { LabFilters } from '@/components/labs/lab-filters';
import { QueryState } from '@/components/ui/query-state';
import { useLabs } from '@/hooks/queries';
import { usePageTitle } from '@/hooks/use-page-title';
import { labSearchBlob } from '@/lib/lab';
import type { LabType } from '@/types/content';

export function LabsPage() {
  usePageTitle('Labs');
  const [params] = useSearchParams();
  const qParam = params.get('q') ?? '';
  const [search, setSearch] = useState(qParam);

  useEffect(() => {
    setSearch(qParam);
  }, [qParam]);
  const [labType, setLabType] = useState<'all' | LabType>('all');
  const query = useLabs();
  const filtered = Boolean(search.trim()) || labType !== 'all';

  const labs = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const digits = needle.replace(/\D/g, '');
    return (query.data ?? [])
      .filter((lab) => labType === 'all' || lab.lab_type?.toLowerCase() === labType)
      .filter((lab) => {
        if (!needle) return true;
        if (labSearchBlob(lab).toLowerCase().includes(needle)) return true;
        if (digits.length < 3) return false;
        return (lab.contact_mobile ?? '').replace(/\D/g, '').includes(digits);
      })
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
  }, [query.data, search, labType]);

  function clearFilters() {
    setSearch('');
    setLabType('all');
  }

  return (
    <div className="mx-auto w-full max-w-none px-4 py-6 sm:px-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy">Labs</h1>
          <p className="mt-1 text-sm text-muted">Testing laboratories, with contact details.</p>
        </div>
        {query.data ? (
          <p className="text-sm font-medium text-muted" aria-live="polite">
            {labs.length === 1 ? '1 lab' : `${labs.length} labs`}
            {filtered ? ` of ${query.data.length}` : ''}
          </p>
        ) : null}
      </div>

      <div className="mt-4">
        <LabFilters
          directory
          search={search}
          labType={labType}
          onSearchChange={setSearch}
          onLabTypeChange={setLabType}
        />
      </div>

      <div className="mt-5">
        {query.isLoading ? (
          <div
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
            aria-busy="true"
            aria-label="Loading labs"
          >
            {[0, 1, 2].map((key) => (
              <div key={key} className="overflow-hidden rounded-xl border border-line bg-white">
                <div className="aspect-[16/10] animate-pulse bg-slate-100" />
                <div className="space-y-2 p-4">
                  <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
                  <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
                  <div className="h-3 w-5/6 animate-pulse rounded bg-slate-100" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <QueryState
            isLoading={false}
            isError={query.isError}
            error={query.error}
            onRetry={() => void query.refetch()}
          >
            {labs.length ? (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                {labs.map((lab) => (
                  <LabCard key={lab.id} lab={lab} compact />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
                <h2 className="text-lg font-bold text-navy">No labs found</h2>
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
                  {filtered
                    ? 'Try another name, address, or contact, or switch the type filter.'
                    : 'Labs will appear here once they are added.'}
                </p>
                {filtered ? (
                  <button
                    type="button"
                    className="mt-4 text-sm font-semibold text-brand hover:underline"
                    onClick={clearFilters}
                  >
                    Clear filters
                  </button>
                ) : null}
              </div>
            )}
          </QueryState>
        )}
      </div>
    </div>
  );
}
