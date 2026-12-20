import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { LoginRequiredDialog } from '@/components/auth/login-required-dialog';
import { LabCard } from '@/components/labs/lab-card';
import { LabFilters } from '@/components/labs/lab-filters';
import { QueryState } from '@/components/ui/query-state';
import { useLabs } from '@/hooks/queries';
import { useAuth } from '@/hooks/use-auth';
import { useLoginRequired } from '@/hooks/use-login-required';
import { usePageTitle } from '@/hooks/use-page-title';
import { labSearchBlob, labTypeLabel } from '@/lib/lab';
import type { LabType } from '@/types/content';

export function LabsPage() {
  usePageTitle('Labs');
  const navigate = useNavigate();
  const { status } = useAuth();
  const signedIn = status === 'authenticated';
  const { loginOpen, loginNext, requireLogin, closeLogin } = useLoginRequired();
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
        if (!signedIn) return lab.name.toLowerCase().includes(needle);
        if (labSearchBlob(lab).toLowerCase().includes(needle)) return true;
        if (digits.length < 3) return false;
        return (lab.contact_mobile ?? '').replace(/\D/g, '').includes(digits);
      })
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
  }, [query.data, search, labType, signedIn]);

  function clearFilters() {
    setSearch('');
    setLabType('all');
  }

  function openLab(labId: string) {
    const href = `/labs/${labId}`;
    if (!requireLogin(href)) return;
    navigate(href);
  }

  return (
    <div className="mx-auto w-full max-w-none px-4 py-6 sm:px-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy">Labs</h1>
          <p className="mt-1 text-sm text-muted">
            {signedIn
              ? 'Testing laboratories, with contact details.'
              : 'Testing laboratories. Login to see full lab details.'}
          </p>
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
          searchPlaceholder={signedIn ? 'Search by name, address, contact...' : 'Search labs by name'}
        />
      </div>

      <div className="mt-5">
        {query.isLoading || status === 'loading' ? (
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
              signedIn ? (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                  {labs.map((lab) => (
                    <LabCard key={lab.id} lab={lab} compact />
                  ))}
                </div>
              ) : (
                <ol className="overflow-hidden rounded-xl border border-line bg-white shadow-sm">
                  {labs.map((lab, index) => (
                    <li key={lab.id} className="border-t border-line first:border-t-0">
                      <button
                        type="button"
                        className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50"
                        onClick={() => openLab(lab.id)}
                      >
                        <span className="w-8 shrink-0 text-sm font-semibold text-muted">
                          {index + 1}
                        </span>
                        <span className="min-w-0 flex-1 text-sm font-semibold text-navy">
                          {lab.name}
                        </span>
                        <span className="shrink-0 text-xs font-semibold text-muted">
                          {labTypeLabel(lab.lab_type)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ol>
              )
            ) : (
              <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
                <h2 className="text-lg font-bold text-navy">No labs found</h2>
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
                  {filtered
                    ? signedIn
                      ? 'Try another name, address, or contact, or switch the type filter.'
                      : 'Try another lab name, or switch the type filter.'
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
      <LoginRequiredDialog open={loginOpen} next={loginNext} onClose={closeLogin} />
    </div>
  );
}
