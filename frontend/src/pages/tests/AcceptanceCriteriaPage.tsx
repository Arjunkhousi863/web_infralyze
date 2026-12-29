import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Pencil, Search, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import {
  LockedBuyButton,
  LockedContentDialog,
  LockedMark,
  useLockedPrompt,
} from '@/components/billing/locked-content';
import { PlanAccessGate, SectionLockNote } from '@/components/billing/plan-access-gate';
import { getPlanRequiredDetail } from '@/lib/plan-access';
import type { PlanRequiredDetail } from '@/types/billing';
import { PageTitle } from '@/components/layout/page';
import { QueryState } from '@/components/ui/query-state';
import { RichTextEditor } from '@/components/ui/rich-text-editor';
import { Spinner } from '@/components/ui/spinner';
import { queryKeys, useAcceptanceCriteria } from '@/hooks/queries';
import { useAuth } from '@/hooks/use-auth';
import { usePermissions } from '@/hooks/use-permissions';
import { usePlanAccess } from '@/hooks/use-plan-access';
import { usePageTitle } from '@/hooks/use-page-title';
import { useToast } from '@/hooks/use-toast';
import { criteriaPlainText, htmlToCriteriaText } from '@/lib/criteria-document';
import { lockBodyScroll } from '@/lib/lock-body-scroll';
import { getErrorMessage } from '@/lib/errors';
import { ACCEPTANCE_WRITE_PERMS, PERM } from '@/lib/permissions';
import { writeSuccessMessage } from '@/lib/writes';
import { testsService } from '@/services/tests.service';
import type { AcceptanceCriterion } from '@/types/content';

const fieldClass =
  'h-10 w-full rounded-md border border-line bg-white px-3 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/15';

function formatListDate(value?: string) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function AcceptanceCriteriaPage() {
  usePageTitle('Acceptance Criteria');
  const { status } = useAuth();
  const { can, canAny, ready } = usePermissions();
  const planAccess = usePlanAccess();
  const locked = useLockedPrompt();
  const [planRequired, setPlanRequired] = useState<PlanRequiredDetail | null>(null);
  const listsReady = status !== 'loading';
  const canCreateCriteria = can(PERM.acceptanceCriteriaCreate);
  const canEditCriteria = can(PERM.acceptanceCriteriaEdit);
  const canDeleteCriteria = can(PERM.acceptanceCriteriaDelete);
  const admin = canAny(ACCEPTANCE_WRITE_PERMS);
  const canAccessCriteria = can(PERM.acceptanceCriteriaAccess) || admin;
  const toast = useToast();
  const client = useQueryClient();
  const query = useAcceptanceCriteria(listsReady, admin);
  const [name, setName] = useState('');
  const [criteria, setCriteria] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingVersion, setEditingVersion] = useState(1);
  const [params] = useSearchParams();
  const qParam = params.get('q') ?? '';
  const openId = params.get('id');
  const [search, setSearch] = useState(qParam);
  const [viewing, setViewing] = useState<AcceptanceCriterion | null>(null);
  const [viewLoading, setViewLoading] = useState(false);
  const openedId = useRef<string | null>(null);

  useEffect(() => {
    setSearch(qParam);
  }, [qParam]);

  function resetForm() {
    setName('');
    setCriteria('');
    setEditingId(null);
    setEditingVersion(1);
  }

  const save = useMutation({
    mutationFn: () => {
      const input = {
        name: name.trim(),
        criteria_text: htmlToCriteriaText(criteria),
        data_version: editingId ? Math.max(editingVersion, 1) : 1,
      };
      return editingId
        ? testsService.updateCriterion(editingId, input)
        : testsService.createCriterion(input);
    },
    onSuccess: async (result) => {
      const wasEditing = Boolean(editingId);
      resetForm();
      await client.invalidateQueries({ queryKey: queryKeys.acceptanceCriteria });
      toast(
        writeSuccessMessage(
          result,
          wasEditing ? 'Acceptance criteria updated' : 'Acceptance criteria posted',
        ),
      );
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  const remove = useMutation({
    mutationFn: (id: string) => testsService.removeCriterion(id),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: queryKeys.acceptanceCriteria });
      toast('Acceptance criteria removed');
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (query.data ?? []).filter((item) => {
      if (!q) return true;
      return `${item.name} ${item.locked ? '' : item.criteria} ${item.posted_by}`.toLowerCase().includes(q);
    });
  }, [query.data, search]);

  async function startEdit(item: AcceptanceCriterion) {
    try {
      const fresh = await testsService.getCriterion(item.id, admin);
      setEditingId(fresh.id);
      setEditingVersion(fresh.data_version || 1);
      setName(fresh.name);
      setCriteria(fresh.criteria_html);
      window.scrollTo({ top: 0 });
    } catch (error) {
      toast(getErrorMessage(error), 'error');
    }
  }

  const canSubmit = Boolean(name.trim() && criteriaPlainText(criteria));

  useEffect(() => {
    if (!viewing) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setViewing(null);
    }
    document.addEventListener('keydown', onKey);
    const unlock = lockBodyScroll();
    return () => {
      document.removeEventListener('keydown', onKey);
      unlock();
    };
  }, [viewing]);

  useEffect(() => {
    if (!openId) {
      openedId.current = null;
      return;
    }
    if (!query.data || openedId.current === openId) return;
    const item = query.data.find((row) => row.id === openId);
    if (!item) {
      openedId.current = openId;
      void testsService
        .getCriterion(openId, admin)
        .catch((error: unknown) => {
          const detail = getPlanRequiredDetail(error);
          if (detail) setPlanRequired(detail);
        });
      return;
    }
    openedId.current = openId;
    if (item.locked) {
      void testsService.getCriterion(item.id, admin).catch((error: unknown) => {
        const detail = getPlanRequiredDetail(error);
        if (detail) setPlanRequired(detail);
      });
      return;
    }
    let cancelled = false;
    setViewing(item);
    setViewLoading(true);
    void testsService
      .getCriterion(item.id, admin)
      .then((fresh) => {
        if (!cancelled) setViewing(fresh);
      })
      .catch((error: unknown) => {
        if (!cancelled) toast(getErrorMessage(error), 'error');
      })
      .finally(() => {
        if (!cancelled) setViewLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [openId, query.data, admin, toast]);

  async function openCriterion(item: AcceptanceCriterion) {
    if (item.locked) {
      locked.showLocked({
        title: item.name,
        section: 'acceptance_criteria',
        plans: item.plans ?? [],
      });
      return;
    }
    setViewing(item);
    setViewLoading(true);
    try {
      const fresh = await testsService.getCriterion(item.id, admin);
      setViewing(fresh);
    } catch (error) {
      const detail = getPlanRequiredDetail(error);
      if (detail) {
        setViewing(null);
        setPlanRequired(detail);
        return;
      }
      toast(getErrorMessage(error), 'error');
    } finally {
      setViewLoading(false);
    }
  }

  if (status === 'loading' || !ready) {
    return (
      <div className="grid min-h-[50vh] place-items-center text-sm font-semibold text-muted">
        <span className="inline-flex items-center gap-2">
          <Spinner />
          Loading acceptance criteria
        </span>
      </div>
    );
  }

  if (!canAccessCriteria) {
    return <Navigate to="/standard-materials" replace />;
  }

  if (planRequired) {
    return (
      <div className="site-container py-8 sm:py-10">
        <PageTitle
          title="Acceptance Criteria"
          subtitle="A shared library of acceptance criteria, posted by everyone in your organization."
        />
        <PlanAccessGate
          detail={planRequired}
          onRetry={() => {
            setPlanRequired(null);
            void query.refetch();
          }}
        />
      </div>
    );
  }

  return (
    <div className="site-container py-8 sm:py-10">
      <PageTitle
        title="Acceptance Criteria"
        subtitle="A shared library of acceptance criteria, posted by everyone in your organization."
      />
      {planAccess.isSectionLocked('acceptance_criteria') ? (
        <div className="mt-6">
          <SectionLockNote section="acceptance_criteria" />
        </div>
      ) : null}

      {(canCreateCriteria || (editingId && canEditCriteria)) ? (
        <form
          className="mt-6 rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
          onSubmit={(event) => {
            event.preventDefault();
            if (!canSubmit) {
              toast('Fill in every required field', 'error');
              return;
            }
            save.mutate();
          }}
        >
          <h2 className="text-sm font-bold text-navy">
            {editingId ? 'Edit acceptance criteria' : 'Post a new acceptance criteria'}
          </h2>
          <label className="mt-3 block text-xs font-semibold text-ink">
            Acceptance criteria name *
            <input
              className={`${fieldClass} mt-1`}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Concrete Slump"
            />
          </label>
          <div className="mt-3 block text-xs font-semibold text-ink">
            Acceptance criteria *
            <div className="mt-1 font-normal">
              <RichTextEditor
                value={criteria}
                onChange={setCriteria}
                placeholder="Acceptance criteria"
              />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            {editingId ? (
              <button
                type="button"
                className="h-9 rounded-md border border-line bg-white px-3 text-sm font-semibold text-ink hover:bg-slate-50"
                onClick={resetForm}
              >
                Cancel
              </button>
            ) : null}
            <button
              type="submit"
              disabled={!canSubmit || save.isPending}
              className="h-9 rounded-md bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              {save.isPending ? 'Saving…' : editingId ? 'Save acceptance criteria' : 'Post acceptance criteria'}
            </button>
          </div>
        </form>
      ) : null}

      <section className="mt-4 overflow-hidden rounded-xl border border-line bg-white shadow-sm">
        <div className="flex flex-col gap-2 border-b border-line px-4 py-3 sm:flex-row sm:items-center">
          <h2 className="text-sm font-bold text-navy">All acceptance criteria</h2>
          <label className="relative block w-full sm:ml-auto sm:max-w-xs">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, criteria…"
              className="h-9 w-full rounded-full border border-line pl-8 pr-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
            />
          </label>
        </div>
        <QueryState
          isLoading={query.isLoading}
          isError={query.isError}
          error={query.error}
          onRetry={() => void query.refetch()}
        >
          <div className="overflow-x-auto">
            <table className="min-w-[48rem] w-full text-left text-sm">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Acceptance criteria</th>
                  {admin ? <th className="px-4 py-3">Posted by</th> : null}
                  {admin ? <th className="px-4 py-3">Date added</th> : null}
                  <th className="px-4 py-3 text-right">Access</th>
                  {admin ? <th className="px-4 py-3 text-right">Action</th> : null}
                </tr>
              </thead>
              <tbody>
                {rows.length ? (
                  rows.map((item) => (
                    <tr
                      key={item.id}
                      className="cursor-pointer border-t border-line align-top hover:bg-slate-50/80"
                      onClick={() => void openCriterion(item)}
                    >
                      <td className="px-4 py-3 font-semibold text-ink">
                        <span className="inline-flex items-center gap-2">
                          {item.name}
                          {item.locked ? <LockedMark /> : null}
                        </span>
                      </td>
                      <td className="max-w-xl px-4 py-3 text-slate-600">
                        <span className="line-clamp-2">{item.locked ? '—' : item.criteria || '—'}</span>
                      </td>
                      {admin ? (
                        <td className="whitespace-nowrap px-4 py-3">{item.posted_by}</td>
                      ) : null}
                      {admin ? (
                        <td className="whitespace-nowrap px-4 py-3">{formatListDate(item.created_at)}</td>
                      ) : null}
                      <td className="px-4 py-3 text-right" onClick={(event) => event.stopPropagation()}>
                        {item.locked ? (
                          <LockedBuyButton
                            title={item.name}
                            section="acceptance_criteria"
                            plans={item.plans ?? []}
                            onOpen={locked.showLocked}
                          />
                        ) : null}
                      </td>
                      {canEditCriteria || canDeleteCriteria ? (
                        <td className="px-4 py-3" onClick={(event) => event.stopPropagation()}>
                          <div className="flex items-center justify-end gap-2">
                            {canEditCriteria ? (
                            <button
                              type="button"
                              className="text-slate-400 hover:text-brand"
                              aria-label={`Edit ${item.name}`}
                              onClick={() => void startEdit(item)}
                            >
                              <Pencil size={15} />
                            </button>
                            ) : null}
                            {canDeleteCriteria ? (
                            <button
                              type="button"
                              className="text-slate-400 hover:text-rose-600"
                              aria-label={`Delete ${item.name}`}
                              onClick={() => {
                                if (window.confirm(`Delete "${item.name}"?`)) remove.mutate(item.id);
                              }}
                            >
                              <Trash2 size={15} />
                            </button>
                            ) : null}
                          </div>
                        </td>
                      ) : null}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={admin ? 5 : 2}
                      className="px-4 py-10 text-center text-sm text-muted"
                    >
                      {search
                        ? 'No acceptance criteria match this search.'
                        : 'No acceptance criteria yet. Posted acceptance criteria will appear here.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </QueryState>
      </section>

      {viewing ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-slate-900/45 px-3 py-6"
          onClick={() => setViewing(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="acceptance-criteria-title"
            className="flex max-h-[min(86dvh,44rem)] w-full max-w-xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
              <h2 id="acceptance-criteria-title" className="text-sm font-bold text-navy sm:text-base">
                {viewing.name}
              </h2>
              <button
                type="button"
                className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-ink"
                aria-label="Close"
                onClick={() => setViewing(null)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-auto px-4 py-3 text-sm leading-6 text-ink sm:px-5">
              {viewLoading ? (
                <div className="grid place-items-center py-10 text-muted">
                  <Spinner />
                </div>
              ) : viewing.criteria_html ? (
                <div
                  className="criteria-detail [&_a]:text-brand [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-line [&_blockquote]:pl-3 [&_h2]:mb-2 [&_h2]:text-sm [&_h2]:font-bold [&_h3]:mb-2 [&_h3]:text-sm [&_h3]:font-bold [&_img]:max-w-full [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-1 [&_table]:my-2 [&_table]:w-full [&_table]:border-collapse [&_table]:text-xs [&_td]:border [&_td]:border-line [&_td]:px-2 [&_td]:py-1.5 [&_td]:align-top [&_th]:border [&_th]:border-line [&_th]:bg-slate-50 [&_th]:px-2 [&_th]:py-1.5 [&_th]:text-left [&_th]:font-bold [&_ul]:list-disc [&_ul]:pl-5"
                  dangerouslySetInnerHTML={{ __html: viewing.criteria_html }}
                />
              ) : (
                <p className="text-muted">{viewing.criteria || 'No acceptance criteria text.'}</p>
              )}
            </div>
            {admin ? (
              <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-2.5 text-xs text-muted sm:px-5">
                <span>Posted by {viewing.posted_by}</span>
                <span>{formatListDate(viewing.created_at)}</span>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
      <LockedContentDialog prompt={locked.prompt} onClose={locked.closeLocked} />
    </div>
  );
}
