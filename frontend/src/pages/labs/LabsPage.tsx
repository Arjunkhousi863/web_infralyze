import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { LabFilters } from '@/components/labs/lab-filters';
import { PageShell, PageTitle } from '@/components/layout/page';
import { LabPreviewCard, LabPreviewSkeleton } from '@/components/labs/lab-preview-card';
import { QueryState } from '@/components/ui/query-state';
import { useLabs } from '@/hooks/queries';
import { useAuth } from '@/hooks/use-auth';
import { usePermissions } from '@/hooks/use-permissions';
import { usePlanAccess } from '@/hooks/use-plan-access';
import { usePageTitle } from '@/hooks/use-page-title';
import { PERM } from '@/lib/permissions';
import { PermissionDenied } from '@/components/auth/permission-gate';
import { LockedContentDialog, useLockedPrompt } from '@/components/billing/locked-content';
import { SectionLockNote } from '@/components/billing/plan-access-gate';
import { labSearchBlob } from '@/lib/lab';
import type { LabType } from '@/types/content';

export function LabsPage() {
  usePageTitle('Labs');
  const navigate = useNavigate();
  const { status } = useAuth();
  const { can, catalogHas, ready } = usePermissions();
  const signedIn = status === 'authenticated';
  const canBrowseLabs = !ready || !catalogHas(PERM.labsView) || can(PERM.labsView);
  const planAccess = usePlanAccess();
  const locked = useLockedPrompt();
  const [params] = useSearchParams();
  const qParam = params.get('q') ?? '';
  const [search, setSearch] = useState(qParam);

  useEffect(() => {
    setSearch(qParam);
  }, [qParam]);
  const [labType, setLabType] = useState<'all' | LabType>('all');
  const query = useLabs(status !== 'loading');
  const filtered = Boolean(search.trim()) || labType !== 'all';

  const labs = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const digits = needle.replace(/\D/g, '');
    return (query.data ?? [])
      .filter((lab) => labType === 'all' || lab.lab_type?.toLowerCase() === labType)
      .filter((lab) => {
        if (!needle) return true;
        if (lab.locked || !signedIn) {
          return [lab.name, lab.locked ? '' : (lab.description ?? ''), lab.lab_type ?? '']
            .join(' ')
            .toLowerCase()
            .includes(needle);
        }
        if (labSearchBlob(lab).toLowerCase().includes(needle)) return true;
        if (digits.length < 3) return false;
        return (lab.contact_mobile ?? '').replace(/\D/g, '').includes(digits);
      });
  }, [query.data, search, labType, signedIn]);

  function clearFilters() {
    setSearch('');
    setLabType('all');
  }

  function openLab(labId: string) {
    const lab = (query.data ?? []).find((item) => item.id === labId);
    if (lab?.locked) {
      locked.showLocked({ title: lab.name, section: 'labs', plans: lab.plans ?? [] });
      return;
    }
    navigate(`/labs/${labId}`);
  }

  if (!canBrowseLabs) {
    return (
      <div className="px-4 py-10">
        <PermissionDenied body="Labs are hidden for your role." />
      </div>
    );
  }

  return (
    <PageShell>
      <PageTitle
        title="Labs"
        subtitle={
          signedIn
            ? 'Testing laboratories. Open a card to see contact details.'
            : 'Testing laboratories. Open a card to see the details available to you.'
        }
        actions={
          query.data ? (
            <p
              className="rounded-full bg-white px-3 py-1 text-sm font-medium text-muted ring-1 ring-line"
              aria-live="polite"
            >
              {labs.length === 1 ? '1 lab' : `${labs.length} labs`}
              {filtered ? ` of ${query.data.length}` : ''}
            </p>
          ) : null
        }
      />

      {planAccess.isSectionLocked('labs') ? (
        <div className="mt-6">
          <SectionLockNote section="labs" />
        </div>
      ) : null}

      <div className="mt-6">
        <LabFilters
          directory
          search={search}
          labType={labType}
          onSearchChange={setSearch}
          onLabTypeChange={setLabType}
          searchPlaceholder={
            signedIn ? 'Search by name, address, contact...' : 'Search labs by name or description'
          }
        />
      </div>

      <div className="mt-5">
        {query.isLoading || status === 'loading' ? (
          <div
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
            aria-busy="true"
            aria-label="Loading labs"
          >
            {[0, 1, 2, 3].map((key) => (
              <LabPreviewSkeleton key={key} />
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
                  <LabPreviewCard
                    key={lab.id}
                    lab={lab}
                    locked={lab.locked === true}
                    onView={() => openLab(lab.id)}
                  />
                ))}
              </div>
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
      <LockedContentDialog prompt={locked.prompt} onClose={locked.closeLocked} />
    </PageShell>
  );
}
