import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, Filter, Pencil, Search, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import {
  LockedBuyButton,
  LockedContentDialog,
  LockedMark,
  useLockedPrompt,
} from '@/components/billing/locked-content';
import { SectionLockNote } from '@/components/billing/plan-access-gate';
import { PageTitle } from '@/components/layout/page';
import { QueryState } from '@/components/ui/query-state';
import { Spinner } from '@/components/ui/spinner';
import { queryKeys, useMasterTests, useTestLookups } from '@/hooks/queries';
import { useAuth } from '@/hooks/use-auth';
import { usePermissions } from '@/hooks/use-permissions';
import { usePlanAccess } from '@/hooks/use-plan-access';
import { usePageTitle } from '@/hooks/use-page-title';
import { useToast } from '@/hooks/use-toast';
import { getErrorMessage } from '@/lib/errors';
import { PERM, TEST_WRITE_PERMS } from '@/lib/permissions';
import { writeSuccessMessage } from '@/lib/writes';
import { testsService } from '@/services/tests.service';
import type { MasterTest, TestLookup, TestMaterial } from '@/types/content';

const fieldClass =
  'h-8 w-full rounded-md border border-line bg-white px-2 text-[13px] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/15';

function sorted<T extends { sort_order?: number; name: string }>(items: T[]): T[] {
  return [...items].sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.name.localeCompare(b.name),
  );
}

function isOperationTarget(name: string) {
  return /operation/i.test(name);
}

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

function idsForNames(options: Array<{ id: string; name: string }>, names: string[]) {
  const wanted = new Set(names.map((name) => name.trim().toLowerCase()));
  return options.filter((item) => wanted.has(item.name.trim().toLowerCase())).map((item) => item.id);
}

export function MasterTestsPage() {
  usePageTitle('Master Tests');
  const { status } = useAuth();
  const { can, canAny, ready } = usePermissions();
  const planAccess = usePlanAccess();
  const locked = useLockedPrompt();
  const listsReady = status !== 'loading';
  const canCreateTests = can(PERM.testsCreate);
  const canEditTests = can(PERM.testsEdit);
  const canDeleteTests = can(PERM.testsDelete);
  const admin = canAny(TEST_WRITE_PERMS);
  const canAccessTests = can(PERM.testsAccess) || admin;
  const toast = useToast();
  const client = useQueryClient();
  const tests = useMasterTests(listsReady, admin);
  const lookups = useTestLookups(listsReady);

  const types = sorted(lookups.data?.types ?? []);
  const materials = sorted(lookups.data?.materials ?? []);
  const testOn = sorted(lookups.data?.testOn ?? []);
  const operations = sorted(lookups.data?.operations ?? []);

  const [name, setName] = useState('');
  const [typeId, setTypeId] = useState('');
  const [testOnId, setTestOnId] = useState('');
  const [materialIds, setMaterialIds] = useState<string[]>([]);
  const [operationIds, setOperationIds] = useState<string[]>([]);
  const [method, setMethod] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingVersion, setEditingVersion] = useState(1);
  const [params] = useSearchParams();
  const qParam = params.get('q') ?? '';
  const [search, setSearch] = useState(qParam);

  useEffect(() => {
    setSearch(qParam);
  }, [qParam]);
  const [filterOpen, setFilterOpen] = useState(false);
  const [typeFilter, setTypeFilter] = useState('');
  const [testOnFilter, setTestOnFilter] = useState('');
  const [newestFirst, setNewestFirst] = useState(true);
  const primed = useRef(false);

  const selectedTestOn = testOn.find((item) => item.id === testOnId);
  const operationMode = selectedTestOn ? isOperationTarget(selectedTestOn.name) : false;

  function defaultTypeId() {
    return types.find((item) => /lab/i.test(item.name))?.id ?? types[0]?.id ?? '';
  }

  function defaultTestOnId() {
    return testOn.find((item) => /material/i.test(item.name))?.id ?? testOn[0]?.id ?? '';
  }

  useEffect(() => {
    if (primed.current || !types.length || !testOn.length) return;
    primed.current = true;
    setTypeId(types.find((item) => /lab/i.test(item.name))?.id ?? types[0]?.id ?? '');
    setTestOnId(testOn.find((item) => /material/i.test(item.name))?.id ?? testOn[0]?.id ?? '');
  }, [types, testOn]);

  function resetForm() {
    setName('');
    setTypeId(defaultTypeId());
    setTestOnId(defaultTestOnId());
    setMaterialIds([]);
    setOperationIds([]);
    setMethod('');
    setEditingId(null);
    setEditingVersion(1);
  }

  const save = useMutation({
    mutationFn: () => {
      const selected = operationMode ? operationIds : materialIds;
      const options = operationMode ? operations : materials;
      const input = {
        test_name: name.trim(),
        test_type: types.find((item) => item.id === typeId)?.name ?? '',
        test_material: options.filter((item) => selected.includes(item.id)).map((item) => item.name),
        test_method: method.trim(),
        test_on: testOn.find((item) => item.id === testOnId)?.name ?? '',
        data_version: editingId ? Math.max(editingVersion, 1) : 1,
      };
      return editingId ? testsService.updateTest(editingId, input) : testsService.createTest(input);
    },
    onSuccess: async (result) => {
      const wasEditing = Boolean(editingId);
      resetForm();
      await client.invalidateQueries({ queryKey: queryKeys.masterTests });
      toast(writeSuccessMessage(result, wasEditing ? 'Test updated' : 'Test posted'));
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  const remove = useMutation({
    mutationFn: (id: string) => testsService.removeTest(id),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: queryKeys.masterTests });
      toast('Test removed');
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  const typeOptions = types.length
    ? types.map((item) => item.name)
    : [...new Set((tests.data ?? []).map((item) => item.test_type).filter(Boolean))];
  const testOnOptions = testOn.length
    ? testOn.map((item) => item.name)
    : [...new Set((tests.data ?? []).map((item) => item.test_on).filter(Boolean))];

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...(tests.data ?? [])]
      .filter((item) => {
        if (typeFilter && item.test_type !== typeFilter) return false;
        if (testOnFilter && item.test_on !== testOnFilter) return false;
        if (!q) return true;
        return [item.name, item.test_type, item.test_on, item.locked ? '' : item.targets, item.locked ? '' : item.method, item.posted_by]
          .join(' ')
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => {
        const delta = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        return newestFirst ? -delta : delta;
      });
  }, [tests.data, search, typeFilter, testOnFilter, newestFirst]);

  async function startEdit(item: MasterTest) {
    try {
      const fresh = await testsService.getTest(item.id, admin);
      const operation = isOperationTarget(fresh.test_on);
      setEditingId(fresh.id);
      setEditingVersion(fresh.data_version || 1);
      setName(fresh.name);
      setTypeId(types.find((type) => type.name === fresh.test_type)?.id ?? '');
      setTestOnId(testOn.find((option) => option.name === fresh.test_on)?.id ?? '');
      setMaterialIds(operation ? [] : idsForNames(materials, fresh.material_names));
      setOperationIds(operation ? idsForNames(operations, fresh.material_names) : []);
      setMethod(fresh.method);
      window.scrollTo({ top: 0 });
    } catch (error) {
      toast(getErrorMessage(error), 'error');
    }
  }

  function toggleId(list: string[], id: string, setter: (next: string[]) => void) {
    setter(list.includes(id) ? list.filter((item) => item !== id) : [...list, id]);
  }

  const canSubmit =
    Boolean(name.trim() && typeId && testOnId && method.trim()) &&
    (operationMode ? operationIds.length > 0 : materialIds.length > 0);

  if (status === 'loading' || !ready) {
    return (
      <div className="grid min-h-[50vh] place-items-center text-sm font-semibold text-muted">
        <span className="inline-flex items-center gap-2">
          <Spinner />
          Loading tests
        </span>
      </div>
    );
  }

  if (!canAccessTests) {
    return <Navigate to="/standard-materials" replace />;
  }

  return (
    <div className="site-container flex flex-col py-8 sm:py-10">
      <PageTitle
        title="Master Tests"
        subtitle="Lab and field tests shared with everyone in your organization."
      />
      {planAccess.isSectionLocked('tests') ? (
        <div className="mt-6">
          <SectionLockNote section="tests" />
        </div>
      ) : null}

      {(canCreateTests || (editingId && canEditTests)) ? (
        <form
          className="mt-6 rounded-2xl border border-line bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
          onSubmit={(event) => {
            event.preventDefault();
            if (!canSubmit) {
              toast('Fill in every required field', 'error');
              return;
            }
            save.mutate();
          }}
        >
          <h2 className="text-[13px] font-bold text-navy">{editingId ? 'Edit test' : 'Post a new test'}</h2>
          <div className="mt-2 grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
            <label className="block text-[11px] font-semibold text-ink">
              Test name *
              <input
                className={`${fieldClass} mt-1`}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Compressive Strength Test"
              />
            </label>
            <label className="block text-[11px] font-semibold text-ink">
              Test type *
              <select
                className={`${fieldClass} mt-1`}
                value={typeId}
                onChange={(event) => setTypeId(event.target.value)}
              >
                <option value="">Select...</option>
                {types.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-[11px] font-semibold text-ink">
              Test on *
              <select
                className={`${fieldClass} mt-1`}
                value={testOnId}
                onChange={(event) => {
                  setTestOnId(event.target.value);
                  setMaterialIds([]);
                  setOperationIds([]);
                }}
              >
                <option value="">Select...</option>
                {testOn.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="block text-[11px] font-semibold text-ink">
              {operationMode ? 'Construction operation *' : 'Test material name *'}
              <TargetPicker
                placeholder="Select..."
                options={operationMode ? operations : materials}
                values={operationMode ? operationIds : materialIds}
                onToggle={(id) =>
                  operationMode
                    ? toggleId(operationIds, id, setOperationIds)
                    : toggleId(materialIds, id, setMaterialIds)
                }
                showStandard={!operationMode}
              />
            </div>
            <label className="block text-[11px] font-semibold text-ink sm:col-span-2 xl:col-span-1">
              Test method *
              <input
                className={`${fieldClass} mt-1`}
                value={method}
                onChange={(event) => setMethod(event.target.value)}
                placeholder="e.g. IS 516"
              />
            </label>
          </div>
          <div className="mt-2 flex justify-end gap-2">
            {editingId ? (
              <button
                type="button"
                className="h-8 rounded-md border border-line bg-white px-3 text-xs font-semibold text-ink hover:bg-slate-50"
                onClick={resetForm}
              >
                Cancel
              </button>
            ) : null}
            <button
              type="submit"
              disabled={!canSubmit || save.isPending}
              className="h-8 rounded-md bg-brand px-3 text-xs font-semibold text-white hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              {save.isPending ? 'Saving…' : editingId ? 'Save test' : 'Post test'}
            </button>
          </div>
        </form>
      ) : null}

      <section className="mt-2 flex min-h-[18rem] min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-white shadow-sm">
        <div className="flex flex-col gap-2 border-b border-line px-3 py-2 sm:flex-row sm:items-center">
          <h2 className="text-[13px] font-bold text-navy">All tests</h2>
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
            <button
              type="button"
              className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-line bg-white px-2.5 text-xs font-semibold text-ink hover:bg-slate-50"
              onClick={() => setFilterOpen((open) => !open)}
            >
              <Filter size={14} />
              Filter
            </button>
            <label className="relative block w-full sm:max-w-xs">
              <Search
                size={14}
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by test name, material, method…"
                className="h-8 w-full rounded-md border border-line pl-8 pr-3 text-xs outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
              />
            </label>
          </div>
        </div>
        {filterOpen ? (
          <div className="grid gap-2 border-b border-line px-3 py-2 sm:grid-cols-2">
            <label className="text-[11px] font-semibold text-ink">
              Test type
              <select
                className={`${fieldClass} mt-1`}
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value)}
              >
                <option value="">All types</option>
                {typeOptions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-[11px] font-semibold text-ink">
              Test on
              <select
                className={`${fieldClass} mt-1`}
                value={testOnFilter}
                onChange={(event) => setTestOnFilter(event.target.value)}
              >
                <option value="">All</option>
                {testOnOptions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
          </div>
        ) : null}
        <QueryState
          isLoading={tests.isLoading}
          isError={tests.isError}
          error={tests.error}
          onRetry={() => void tests.refetch()}
        >
          <div className="max-h-[min(70vh,40rem)] overflow-auto">
            <table className="min-w-[52rem] w-full text-left text-[13px]">
              <thead className="sticky top-0 bg-slate-50 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-2.5 py-2">#</th>
                  <th className="px-2.5 py-2">Test</th>
                  <th className="px-2.5 py-2">Type</th>
                  <th className="px-2.5 py-2">Test on</th>
                  <th className="px-2.5 py-2">Material / Operation</th>
                  <th className="px-2.5 py-2">Method</th>
                  {admin ? (
                    <th className="px-2.5 py-2">
                      <button type="button" onClick={() => setNewestFirst((value) => !value)}>
                        Date added {newestFirst ? '↓' : '↑'}
                      </button>
                    </th>
                  ) : null}
                  <th className="px-2.5 py-2">Posted by</th>
                  <th className="px-2.5 py-2 text-right">Access</th>
                  {admin ? <th className="px-2.5 py-2 text-right">Action</th> : null}
                </tr>
              </thead>
              <tbody>
                {rows.length ? (
                  rows.map((item, index) => (
                    <tr
                      key={item.id || `${item.name}-${index}`}
                      className={`border-t border-line align-top hover:bg-slate-50/80 ${item.locked ? 'cursor-pointer' : ''}`}
                      onClick={() => {
                        if (!item.locked) return;
                        locked.showLocked({ title: item.name, section: 'tests', plans: item.plans ?? [] });
                      }}
                    >
                      <td className="px-2.5 py-1.5 text-muted">{index + 1}</td>
                      <td className="px-2.5 py-1.5 font-semibold text-ink">
                        <span className="inline-flex items-center gap-2">
                          {item.name}
                          {item.locked ? <LockedMark /> : null}
                        </span>
                      </td>
                      <td className="px-2.5 py-1.5">
                        <span className="inline-flex rounded-full bg-blue-50 px-1.5 py-0.5 text-[11px] font-semibold text-brand">
                          {item.test_type || '—'}
                        </span>
                      </td>
                      <td className="px-2.5 py-1.5">{item.test_on || '—'}</td>
                      <td className="max-w-sm px-2.5 py-1.5 text-slate-600">{item.locked ? '—' : item.targets}</td>
                      <td className="px-2.5 py-1.5">{item.locked ? '—' : item.method || '—'}</td>
                      {admin ? (
                        <td className="whitespace-nowrap px-2.5 py-1.5">{formatListDate(item.created_at)}</td>
                      ) : null}
                      <td className="px-2.5 py-1.5">{item.posted_by}</td>
                      <td className="px-2.5 py-1.5 text-right" onClick={(event) => event.stopPropagation()}>
                        {item.locked ? (
                          <LockedBuyButton
                            title={item.name}
                            section="tests"
                            plans={item.plans ?? []}
                            onOpen={locked.showLocked}
                          />
                        ) : null}
                      </td>
                      {canEditTests || canDeleteTests ? (
                        <td className="px-2.5 py-1.5">
                          <div className="flex items-center justify-end gap-2">
                            {canEditTests ? (
                            <button
                              type="button"
                              className="text-muted hover:text-brand"
                              aria-label={`Edit ${item.name}`}
                              onClick={() => void startEdit(item)}
                            >
                              <Pencil size={15} />
                            </button>
                            ) : null}
                            {canDeleteTests ? (
                            <button
                              type="button"
                              className="text-muted hover:text-rose-600"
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
                    <td colSpan={admin ? 10 : 8} className="px-3 py-8 text-center text-xs text-muted">
                      {search || typeFilter || testOnFilter
                        ? 'No tests match this search.'
                        : 'No tests yet. Posted lab and field tests will appear here.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </QueryState>
      </section>
      <LockedContentDialog prompt={locked.prompt} onClose={locked.closeLocked} />
    </div>
  );
}

function TargetPicker({
  options,
  values,
  onToggle,
  placeholder,
  showStandard,
}: {
  options: Array<TestLookup | TestMaterial>;
  values: string[];
  onToggle: (id: string) => void;
  placeholder: string;
  showStandard: boolean;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const selected = options.filter((item) => values.includes(item.id));

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  return (
    <div className="relative mt-1" ref={root}>
      <button
        type="button"
        className={`${fieldClass} flex items-center justify-between gap-2 text-left`}
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
      >
        <span className="truncate">
          {selected.length ? selected.map((item) => item.name).join(', ') : placeholder}
        </span>
        <ChevronDown size={14} className="shrink-0 text-muted" />
      </button>
      {open ? (
        <div className="absolute left-0 z-20 mt-1 max-h-56 w-full min-w-[16rem] max-w-[min(20rem,calc(100vw-2rem))] overflow-auto rounded-md border border-line bg-white p-1.5 shadow-lg sm:left-auto sm:right-0 sm:w-80">
          {options.length ? (
            options.map((item) => (
              <label
                key={item.id}
                className="flex items-center gap-2 rounded px-2 py-1 text-[13px] font-medium hover:bg-slate-50"
              >
                <input
                  type="checkbox"
                  checked={values.includes(item.id)}
                  onChange={() => onToggle(item.id)}
                />
                <span className="min-w-0 flex-1">{item.name}</span>
                {showStandard && 'is_standard' in item ? (
                  <span className="shrink-0 text-[10px] font-bold text-muted">
                    {item.is_standard ? 'Standard' : 'Non-standard'}
                  </span>
                ) : null}
              </label>
            ))
          ) : (
            <p className="px-2 py-2 text-sm font-medium text-muted">Nothing to select yet.</p>
          )}
        </div>
      ) : null}
    </div>
  );
}
