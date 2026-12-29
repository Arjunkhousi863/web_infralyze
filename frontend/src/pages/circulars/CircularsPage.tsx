import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Download, Eye, FileText, Filter, Pencil, Search, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  LockedBuyButton,
  LockedContentDialog,
  LockedMark,
  useLockedPrompt,
} from '@/components/billing/locked-content';
import { PlanAccessGate, SectionLockNote } from '@/components/billing/plan-access-gate';
import { PageShell, PageTitle } from '@/components/layout/page';
import { QueryState } from '@/components/ui/query-state';
import { RichTextEditor } from '@/components/ui/rich-text-editor';
import { Spinner } from '@/components/ui/spinner';
import { useCircularLookups } from '@/hooks/queries';
import { useAuth } from '@/hooks/use-auth';
import { usePermissions } from '@/hooks/use-permissions';
import { usePlanAccess } from '@/hooks/use-plan-access';
import { usePageTitle } from '@/hooks/use-page-title';
import { useToast } from '@/hooks/use-toast';
import { htmlToCriteriaText, criteriaPlainText } from '@/lib/criteria-document';
import { lockBodyScroll } from '@/lib/lock-body-scroll';
import { getErrorMessage } from '@/lib/errors';
import { getPlanRequiredDetail } from '@/lib/plan-access';
import { CIRCULAR_WRITE_PERMS, PERM } from '@/lib/permissions';
import { writeSuccessMessage } from '@/lib/writes';
import { cachedCirculars, circularsService, downloadCircular } from '@/services/circulars.service';
import type { PlanRequiredDetail } from '@/types/billing';
import type { CircularRecord } from '@/types/content';

const fieldClass =
  'h-9 w-full rounded-md border border-line bg-white px-2.5 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/15';

function today() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

function formatListDate(value?: string) {
  if (!value) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  const date = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

function isCircularDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function CircularsPage() {
  usePageTitle('Circulars');
  const { status } = useAuth();
  const { can, canAny } = usePermissions();
  const planAccess = usePlanAccess();
  const locked = useLockedPrompt();
  const canCreateCirculars = can(PERM.circularsCreate);
  const canEditCirculars = can(PERM.circularsEdit);
  const canDeleteCirculars = can(PERM.circularsDelete);
  const canSeeUploader = can(PERM.circularsSeeUploader);
  const admin = canAny(CIRCULAR_WRITE_PERMS);
  const toast = useToast();
  const [planRequired, setPlanRequired] = useState<PlanRequiredDetail | null>(null);
  const client = useQueryClient();
  const [params, setParams] = useSearchParams();
  const lookups = useCircularLookups(admin);
  const [records, setRecords] = useState<CircularRecord[]>(() => cachedCirculars(admin) ?? []);
  const [listLoading, setListLoading] = useState(() => !(cachedCirculars(admin)?.length));
  const [listError, setListError] = useState<unknown>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (status === 'loading') return;
    let cancelled = false;
    const cached = cachedCirculars(admin);
    if (cached?.length) {
      setRecords(cached);
      setListLoading(false);
    } else {
      setListLoading(true);
    }
    setListError(null);
    setLoadingMore(true);
    let showedFirstPage = Boolean(cached?.length);
    void circularsService
      .list(admin, (items) => {
        if (cancelled) return;
        if (!showedFirstPage) {
          showedFirstPage = true;
          setRecords(items);
        }
        setListLoading(false);
      })
      .then((items) => {
        if (cancelled) return;
        setRecords(items);
        setListLoading(false);
        setLoadingMore(false);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setListError(error);
        setListLoading(false);
        setLoadingMore(false);
      });
    return () => {
      cancelled = true;
    };
  }, [status, admin, reloadKey]);

  const query = {
    data: records,
    isLoading: listLoading,
    isError: Boolean(listError) && records.length === 0,
    error: listError,
    refetch: () => setReloadKey((value) => value + 1),
  };

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('General');
  const [circularDate, setCircularDate] = useState(today());
  const [issuedBy, setIssuedBy] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingVersion, setEditingVersion] = useState(1);
  const [currentFileName, setCurrentFileName] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const primed = useRef(false);

  const qParam = params.get('q') ?? '';
  const openId = params.get('id');
  const [search, setSearch] = useState(qParam);
  const [filterOpen, setFilterOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [issuerFilter, setIssuerFilter] = useState('');
  const [newestFirst, setNewestFirst] = useState(true);
  const [viewing, setViewing] = useState<CircularRecord | null>(null);
  const [viewLoading, setViewLoading] = useState(false);
  const openedId = useRef<string | null>(null);

  const categories = useMemo(() => lookups.data?.categories ?? [], [lookups.data?.categories]);
  const issuers = useMemo(() => lookups.data?.issuers ?? [], [lookups.data?.issuers]);

  useEffect(() => {
    setSearch(qParam);
  }, [qParam]);

  useEffect(() => {
    if (primed.current || !admin || !lookups.data) return;
    primed.current = true;
    const general = lookups.data.categories.find((item) => item.name.toLowerCase() === 'general');
    setCategory(general?.name ?? lookups.data.categories[0]?.name ?? '');
    setIssuedBy(lookups.data.issuers[0]?.name ?? '');
  }, [admin, lookups.data]);

  function resetForm() {
    setTitle('');
    const general = categories.find((item) => item.name.toLowerCase() === 'general');
    setCategory(general?.name ?? categories[0]?.name ?? 'General');
    setCircularDate(today());
    setIssuedBy(issuers[0]?.name ?? '');
    setDescription('');
    setFile(null);
    setEditingId(null);
    setEditingVersion(1);
    setCurrentFileName('');
    if (fileRef.current) fileRef.current.value = '';
  }

  async function refresh() {
    setReloadKey((value) => value + 1);
    await client.invalidateQueries({ queryKey: ['circulars'] });
  }

  const save = useMutation({
    mutationFn: () => {
      const input = {
        title: title.trim(),
        issued_by: issuedBy.trim(),
        category: category.trim() || 'General',
        circular_date: circularDate.trim(),
        description: htmlToCriteriaText(description),
        data_version: editingId ? Math.max(editingVersion, 1) : 1,
        file,
      };
      return editingId ? circularsService.update(editingId, input) : circularsService.create(input);
    },
    onSuccess: async (result) => {
      const wasEditing = Boolean(editingId);
      resetForm();
      await refresh();
      toast(writeSuccessMessage(result, wasEditing ? 'Circular updated' : 'Circular posted'));
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  const remove = useMutation({
    mutationFn: (id: string) => circularsService.remove(id),
    onSuccess: async () => {
      await refresh();
      toast(writeSuccessMessage(undefined, 'Circular removed'));
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  const categoryOptions = useMemo(() => {
    const names = new Set<string>();
    categories.forEach((item) => names.add(item.name));
    records.forEach((item) => {
      if (item.category) names.add(item.category);
    });
    return [...names].sort((a, b) => a.localeCompare(b));
  }, [categories, records]);

  const issuerOptions = useMemo(() => {
    const names = new Set<string>();
    issuers.forEach((item) => names.add(item.name));
    records.forEach((item) => {
      if (item.issued_by) names.add(item.issued_by);
    });
    return [...names].sort((a, b) => a.localeCompare(b));
  }, [issuers, records]);

  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return [...records]
      .filter((item) => {
        if (categoryFilter && item.category !== categoryFilter) return false;
        if (issuerFilter && item.issued_by !== issuerFilter) return false;
        if (!needle) return true;
        return [item.title, item.category, item.issued_by, item.locked ? '' : item.description, item.uploader_name]
          .join(' ')
          .toLowerCase()
          .includes(needle);
      })
      .sort((a, b) => {
        const left = a.circular_date || a.created_at;
        const right = b.circular_date || b.created_at;
        const delta = left.localeCompare(right);
        return newestFirst ? -delta : delta;
      });
  }, [records, search, categoryFilter, issuerFilter, newestFirst]);

  async function openCircular(item: CircularRecord) {
    if (item.locked) {
      locked.showLocked({ title: item.title, section: 'circulars', plans: item.plans ?? [] });
      return;
    }
    setPlanRequired(null);
    setViewing(item);
    setViewLoading(true);
    try {
      const fresh = await circularsService.get(item.id, admin);
      setViewing(fresh);
    } catch (error) {
      const locked = getPlanRequiredDetail(error);
      if (locked) {
        setViewing(null);
        setPlanRequired(locked);
      } else {
        toast(getErrorMessage(error), 'error');
      }
    } finally {
      setViewLoading(false);
    }
  }

  useEffect(() => {
    if (!openId) {
      openedId.current = null;
      setPlanRequired(null);
      return;
    }
    if (status === 'loading' || listLoading || openedId.current === openId) return;
    const item = records.find((row) => row.id === openId);
    openedId.current = openId;
    if (item && !item.locked) {
      void openCircular(item);
      return;
    }
    setViewing(null);
    setViewLoading(true);
    void circularsService
      .get(openId, admin)
      .then((fresh) => {
        setPlanRequired(null);
        setViewing(fresh);
      })
      .catch((error: unknown) => {
        const locked = getPlanRequiredDetail(error);
        if (locked) {
          setPlanRequired(locked);
          return;
        }
        toast(getErrorMessage(error), 'error');
      })
      .finally(() => setViewLoading(false));
    // Open a circular once when the page is reached with ?id=, including locked rows hidden from the list.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openId, records, status, listLoading]);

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

  async function startEdit(item: CircularRecord) {
    try {
      const fresh = await circularsService.get(item.id, true);
      setEditingId(fresh.id);
      setEditingVersion(fresh.data_version || 1);
      setTitle(fresh.title);
      setCategory(fresh.category);
      setCircularDate(fresh.circular_date?.slice(0, 10) || '');
      setIssuedBy(fresh.issued_by);
      setDescription(fresh.description_html);
      setFile(null);
      setCurrentFileName(fresh.file_name);
      if (fileRef.current) fileRef.current.value = '';
      window.scrollTo({ top: 0 });
    } catch (error) {
      toast(getErrorMessage(error), 'error');
    }
  }

  async function download(item: CircularRecord) {
    setPlanRequired(null);
    try {
      const fresh = item.download_url || item.file_url ? item : await circularsService.get(item.id, admin);
      await downloadCircular(fresh);
    } catch (error) {
      const locked = getPlanRequiredDetail(error);
      if (locked) setPlanRequired(locked);
      else toast(getErrorMessage(error), 'error');
    }
  }

  function viewPdf(item: CircularRecord) {
    window.open(`/circulars/view/${item.id}`, '_blank', 'noopener,noreferrer');
  }

  const canSubmit =
    Boolean(
      title.trim() && issuedBy.trim() && isCircularDate(circularDate) && criteriaPlainText(description),
    ) && (Boolean(editingId) || Boolean(file));

  if (status === 'loading') {
    return (
      <div className="grid min-h-[50vh] place-items-center text-sm font-semibold text-muted">
        <span className="inline-flex items-center gap-2">
          <Spinner />
          Loading circulars
        </span>
      </div>
    );
  }

  if (planRequired) {
    return (
      <PageShell>
        <PageTitle
          title="Circulars"
          subtitle="Departmental circulars for civil engineering teams."
        />
        <PlanAccessGate
          detail={planRequired}
          onRetry={() => {
            openedId.current = null;
            setPlanRequired(null);
            setReloadKey((value) => value + 1);
          }}
        />
      </PageShell>
    );
  }

  return (
    <PageShell>
      <PageTitle
        title="Circulars"
        subtitle="Departmental circulars for civil engineering teams."
      />
      {planAccess.isSectionLocked('circulars') ? (
        <div className="mt-6">
          <SectionLockNote section="circulars" />
        </div>
      ) : null}

      {(canCreateCirculars || (editingId && canEditCirculars)) ? (
        <form
          className="mt-6 rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
          onSubmit={(event) => {
            event.preventDefault();
            if (!isCircularDate(circularDate)) {
              toast('Circular date is required', 'error');
              return;
            }
            if (!canSubmit) {
              toast('Fill in every required field and choose a PDF', 'error');
              return;
            }
            save.mutate();
          }}
        >
          <h2 className="text-sm font-bold text-navy">
            {editingId ? 'Edit circular' : 'Post a new circular'}
          </h2>
          <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1.6fr)_minmax(8rem,0.7fr)_minmax(8rem,0.7fr)_minmax(8rem,0.8fr)]">
            <label className="block text-xs font-semibold text-ink">
              Circular title *
              <input
                className={`${fieldClass} mt-1`}
                value={title}
                maxLength={500}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="e.g. Guidelines for road & bridge maintenance during monsoon"
              />
            </label>
            <label className="block text-xs font-semibold text-ink">
              Category
              <select
                className={`${fieldClass} mt-1`}
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                <option value="">Select category</option>
                {categoryOptions.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
                {category && !categoryOptions.includes(category) ? (
                  <option value={category}>{category}</option>
                ) : null}
              </select>
            </label>
            <label className="block text-xs font-semibold text-ink">
              Circular date *
              <input
                className={`${fieldClass} mt-1`}
                type="date"
                required
                value={circularDate}
                onChange={(event) => setCircularDate(event.target.value)}
              />
            </label>
            <label className="block text-xs font-semibold text-ink">
              Issued by *
              <select
                className={`${fieldClass} mt-1`}
                value={issuedBy}
                onChange={(event) => setIssuedBy(event.target.value)}
              >
                <option value="">Select issuer</option>
                {issuerOptions.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
                {issuedBy && !issuerOptions.includes(issuedBy) ? (
                  <option value={issuedBy}>{issuedBy}</option>
                ) : null}
              </select>
            </label>
          </div>

          <div className="mt-3 block text-xs font-semibold text-ink">
            Description *
            <span className="ml-1 font-medium text-muted">
              Tip: add both a Hindi and an English version so everyone can read it.
            </span>
            <div className="mt-1 font-normal">
              <RichTextEditor
                value={description}
                onChange={setDescription}
                placeholder="Description in Hindi and English"
              />
            </div>
          </div>

          {lookups.isError ? (
            <p className="mt-2 text-xs font-medium text-rose-600">{getErrorMessage(lookups.error)}</p>
          ) : null}

          <div className="mt-3 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <label className="block text-xs font-semibold text-ink">
              PDF file {editingId ? '' : '*'}
              <input
                ref={fileRef}
                type="file"
                accept="application/pdf,.pdf"
                className="mt-1 block w-full text-sm file:mr-3 file:rounded-md file:border file:border-line file:bg-white file:px-2 file:py-1 file:text-xs file:font-semibold"
                onChange={(event) => {
                  const next = event.target.files?.[0] ?? null;
                  if (next && next.type && next.type !== 'application/pdf' && !next.name.toLowerCase().endsWith('.pdf')) {
                    toast('Choose a PDF file', 'error');
                    event.target.value = '';
                    setFile(null);
                    return;
                  }
                  setFile(next);
                }}
              />
              {editingId && currentFileName && !file ? (
                <span className="mt-1 block text-xs font-medium text-muted">
                  Current file: {currentFileName}
                </span>
              ) : null}
            </label>
            <div className="flex flex-wrap items-center gap-3">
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
                {save.isPending ? 'Saving…' : editingId ? 'Save circular' : 'Post circular'}
              </button>
            </div>
          </div>
        </form>
      ) : null}

      <section className="mt-6 overflow-hidden rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col gap-2 border-b border-line px-4 py-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-navy">All circulars</h2>
            {loadingMore && records.length ? (
              <span className="text-xs font-medium text-muted">Loading more circulars…</span>
            ) : null}
          </div>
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
                placeholder="Search by title, category, issuer, description..."
                className="h-8 w-full rounded-md border border-line pl-8 pr-3 text-xs outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
              />
            </label>
          </div>
        </div>
        {filterOpen ? (
          <div className="grid gap-2 border-b border-line px-3 py-2 sm:grid-cols-2">
            <label className="text-xs font-semibold text-ink">
              Category
              <select
                className={`${fieldClass} mt-1`}
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
              >
                <option value="">All categories</option>
                {categoryOptions.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold text-ink">
              Issued by
              <select
                className={`${fieldClass} mt-1`}
                value={issuerFilter}
                onChange={(event) => setIssuerFilter(event.target.value)}
              >
                <option value="">All issuers</option>
                {issuerOptions.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        ) : null}
        <QueryState
          isLoading={query.isLoading}
          isError={query.isError}
          error={query.error}
          onRetry={() => void query.refetch()}
        >
          <div className="overflow-x-auto">
            <table className="min-w-[56rem] w-full text-left text-[13px]">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-3 py-2.5">#</th>
                  <th className="px-3 py-2.5">Title</th>
                  <th className="px-3 py-2.5">Category</th>
                  <th className="px-3 py-2.5">Issued by</th>
                  {admin ? (
                    <th className="px-3 py-2.5">
                      <button type="button" onClick={() => setNewestFirst((value) => !value)}>
                        Circular date {newestFirst ? '↓' : '↑'}
                      </button>
                    </th>
                  ) : null}
                  {canSeeUploader ? <th className="px-3 py-2.5">Uploaded by</th> : null}
                  {admin ? <th className="px-3 py-2.5">Uploaded date</th> : null}
                  <th className="px-3 py-2.5 text-right">ACTION</th>
                </tr>
              </thead>
              <tbody>
                {rows.length ? (
                  rows.map((item, index) => (
                    <tr
                      key={item.id}
                      className="cursor-pointer border-t border-line align-top hover:bg-slate-50/80"
                      onClick={() => void openCircular(item)}
                    >
                      <td className="px-3 py-2.5 text-muted">{index + 1}</td>
                      <td className="max-w-xl px-3 py-2.5">
                        <div className="flex items-start gap-2">
                          <FileText size={15} className="mt-0.5 shrink-0 text-rose-500" />
                          <div className="min-w-0">
                            <p className="inline-flex items-center gap-2 font-semibold text-ink">
                              {item.title}
                              {item.locked ? <LockedMark /> : null}
                            </p>
                            {!item.locked && item.description ? (
                              <p className="mt-0.5 line-clamp-1 text-xs text-muted">{item.description}</p>
                            ) : null}
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        {item.category ? (
                          <span className="inline-flex max-w-[9rem] truncate text-[12px] font-semibold text-violet-600">
                            {item.category}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-3 py-2.5">{item.issued_by || '—'}</td>
                      {admin ? (
                        <td className="whitespace-nowrap px-3 py-2.5">{formatListDate(item.circular_date)}</td>
                      ) : null}
                      {canSeeUploader ? <td className="px-3 py-2.5">{item.uploader_name}</td> : null}
                      {admin ? (
                        <td className="whitespace-nowrap px-3 py-2.5">{formatListDate(item.created_at)}</td>
                      ) : null}
                      <td className="px-3 py-2.5" onClick={(event) => event.stopPropagation()}>
                        <div className="flex items-center justify-end gap-2 text-slate-400">
                          {item.locked ? (
                            <LockedBuyButton
                              title={item.title}
                              section="circulars"
                              plans={item.plans ?? []}
                              onOpen={locked.showLocked}
                            />
                          ) : (
                            <>
                          <button
                            type="button"
                            aria-label={`View ${item.title}`}
                            className="hover:text-brand"
                            onClick={() => void openCircular(item)}
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            type="button"
                            aria-label={`Download ${item.title}`}
                            className="hover:text-brand"
                            onClick={() => void download(item)}
                          >
                            <Download size={15} />
                          </button>
                            </>
                          )}
                          {canEditCirculars ? (
                              <button
                                type="button"
                                aria-label={`Edit ${item.title}`}
                                className="hover:text-brand"
                                onClick={() => void startEdit(item)}
                              >
                                <Pencil size={15} />
                              </button>
                          ) : null}
                          {canDeleteCirculars ? (
                              <button
                                type="button"
                                aria-label={`Delete ${item.title}`}
                                className="hover:text-rose-600"
                                onClick={() => {
                                  if (window.confirm(`Delete "${item.title}"? Its PDF will be removed too.`)) {
                                    remove.mutate(item.id);
                                  }
                                }}
                              >
                                <Trash2 size={15} />
                              </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={admin ? 8 : 5} className="px-4 py-10 text-center text-sm text-muted">
                      {search || categoryFilter || issuerFilter
                        ? 'No circulars match this search.'
                        : 'No circulars yet.'}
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
          onClick={() => {
            setViewing(null);
            if (openId) {
              const next = new URLSearchParams(params);
              next.delete('id');
              setParams(next, { replace: true });
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="circular-dialog-title"
            className="flex max-h-[min(86dvh,40rem)] w-full max-w-lg flex-col overflow-hidden rounded-xl bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 px-4 pt-4 sm:px-5">
              <div className="flex min-w-0 items-start gap-2">
                <FileText size={18} className="mt-0.5 shrink-0 text-rose-500" />
                <h2 id="circular-dialog-title" className="text-sm font-bold leading-5 text-navy sm:text-base">
                  {viewing.title}
                </h2>
              </div>
              <button
                type="button"
                className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-ink"
                aria-label="Close"
                onClick={() => {
                  setViewing(null);
                  if (openId) {
                    const next = new URLSearchParams(params);
                    next.delete('id');
                    setParams(next, { replace: true });
                  }
                }}
              >
                <X size={16} />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-auto px-4 py-3 sm:px-5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                {viewing.category ? (
                  <span className="inline-flex rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700">
                    {viewing.category}
                  </span>
                ) : null}
                <span>{viewing.issued_by}</span>
                {admin ? <span>{formatListDate(viewing.circular_date)}</span> : null}
              </div>
              {viewLoading ? (
                <div className="grid place-items-center py-8 text-muted">
                  <Spinner />
                </div>
              ) : viewing.description_html ? (
                <div
                  className="mt-3 text-sm leading-6 text-ink [&_a]:text-brand [&_a]:underline [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-1 [&_ul]:list-disc [&_ul]:pl-5"
                  dangerouslySetInnerHTML={{ __html: viewing.description_html }}
                />
              ) : (
                <p className="mt-3 text-sm leading-6 text-ink">{viewing.description || 'No description.'}</p>
              )}
              {canSeeUploader ? (
                <p className="mt-3 text-xs text-muted">Uploaded by {viewing.uploader_name}</p>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2 px-4 pb-4 sm:px-5">
              <button
                type="button"
                className="inline-flex h-9 items-center rounded-md bg-brand px-3 text-sm font-semibold text-white hover:bg-brand-dark"
                onClick={() => viewPdf(viewing)}
              >
                View PDF
              </button>
              <button
                type="button"
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line bg-white px-3 text-sm font-semibold text-ink hover:bg-slate-50"
                onClick={() => void download(viewing)}
              >
                <Download size={14} />
                Download
              </button>
            </div>
          </div>
        </div>
      ) : null}
      <LockedContentDialog prompt={locked.prompt} onClose={locked.closeLocked} />
    </PageShell>
  );
}
