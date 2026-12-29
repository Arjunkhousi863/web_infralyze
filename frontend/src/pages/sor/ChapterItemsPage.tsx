import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Copy, Eye, Filter, FlaskConical, GripVertical, Pencil, Search, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { LoginRequiredDialog } from '@/components/auth/login-required-dialog';
import {
  LockedBuyButton,
  LockedContentDialog,
  LockedMark,
  useLockedPrompt,
} from '@/components/billing/locked-content';
import { SectionLockNote } from '@/components/billing/plan-access-gate';
import { Breadcrumbs, Container } from '@/components/layout/page';
import { SorPager } from '@/components/sor/sor-pager';
import { EmptyState, QueryState } from '@/components/ui/query-state';
import { InlineRichText } from '@/components/ui/rich-text';
import { Spinner } from '@/components/ui/spinner';
import {
  useChapter,
  useChapterItems,
  useChapters,
  useProjectCategories,
} from '@/hooks/queries';
import { useAuth } from '@/hooks/use-auth';
import { useLoginRequired } from '@/hooks/use-login-required';
import { usePermissions } from '@/hooks/use-permissions';
import { usePlanAccess } from '@/hooks/use-plan-access';
import { usePageTitle } from '@/hooks/use-page-title';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/lib/errors';
import { CHAPTER_ITEM_DETAIL_WRITE_PERMS, CHAPTER_ITEM_WRITE_PERMS, PERM } from '@/lib/permissions';
import { writeSuccessMessage } from '@/lib/writes';
import { chapterItemsService } from '@/services/chapter-items.service';
import type { ChapterItem } from '@/types/content';

type FormState = {
  item_number: string;
  title: string;
  unit: string;
  rate: string;
  description: string;
};

const blankForm = (): FormState => ({
  item_number: '',
  title: '',
  unit: '',
  rate: '',
  description: '',
});

const fieldClass =
  'mt-1 h-10 w-full rounded-md border border-line bg-white px-3 text-sm outline-none focus:border-brand focus:ring-4 focus:ring-brand/15';

function formatRate(value?: number | null): string {
  if (value == null || Number.isNaN(value)) return '—';
  return `₹ ${value.toLocaleString('en-IN')}`;
}

function formFromItem(item: ChapterItem): FormState {
  return {
    item_number: item.item_number,
    title: item.title,
    unit: item.unit ?? '',
    rate: item.rate == null ? '' : String(item.rate),
    description: item.description ?? '',
  };
}

export function ChapterItemsPage() {
  const { slug = '', chapterId = '' } = useParams();
  const navigate = useNavigate();
  const { status } = useAuth();
  const { can, canAny } = usePermissions();
  const canManageItems = can('chapter_items.manage');
  const canCreateItems = can(PERM.chapterItemsCreate) || canManageItems;
  const canEditItems = can(PERM.chapterItemsEdit) || canManageItems;
  const canDeleteItems = can(PERM.chapterItemsDelete) || canManageItems;
  const canManageDetails = canAny(CHAPTER_ITEM_DETAIL_WRITE_PERMS);
  const admin = canAny(CHAPTER_ITEM_WRITE_PERMS);
  const planAccess = usePlanAccess();
  const { loginOpen, loginNext, requireLogin, closeLogin } = useLoginRequired();
  const locked = useLockedPrompt();
  const toast = useToast();
  const client = useQueryClient();
  const categories = useProjectCategories();
  const category = categories.data?.find((item) => item.slug === slug);
  const ready = status !== 'loading';
  const chapter = useChapter(ready && Boolean(chapterId), admin, chapterId);
  const chapters = useChapters(ready && Boolean(category?.id), false, category?.id ?? '');
  const items = useChapterItems(ready && Boolean(chapterId), admin, chapterId);
  const [search, setSearch] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [form, setForm] = useState<FormState>(blankForm());
  const [editing, setEditing] = useState<ChapterItem | null>(null);
  const [ordered, setOrdered] = useState<ChapterItem[]>([]);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);
  const dragAllowed = useRef(false);
  const title = chapter.data?.title ?? 'Chapter items';
  usePageTitle(title);

  useEffect(() => {
    if (items.data) setOrdered(items.data);
  }, [items.data]);

  function openItem(item: ChapterItem) {
    if (item.locked) {
      locked.showLocked({
        title: `${item.item_number} ${item.title}`,
        section: 'chapter_items',
        plans: item.plans ?? [],
      });
      return;
    }
    const href = `/sors/${slug}/chapters/${chapterId}/items/${item.id}`;
    navigate(href);
  }

  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return ordered.filter((item) => {
      if (!needle) return true;
      return [
        item.item_number,
        item.title,
        item.locked ? '' : (item.description ?? ''),
        item.unit ?? '',
        item.locked || item.rate == null ? '' : String(item.rate),
        item.added_by_name ?? '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(needle);
    });
  }, [ordered, search]);

  const previousChapter = useMemo(() => {
    const list = chapters.data ?? [];
    const index = list.findIndex((item) => item.id === chapterId);
    if (index <= 0) return null;
    return list[index - 1];
  }, [chapters.data, chapterId]);

  const nextChapter = useMemo(() => {
    const list = chapters.data ?? [];
    const index = list.findIndex((item) => item.id === chapterId);
    if (index < 0 || index >= list.length - 1) return null;
    return list[index + 1];
  }, [chapters.data, chapterId]);

  function resetForm() {
    setForm(blankForm());
    setEditing(null);
  }

  async function refresh() {
    await client.invalidateQueries({ queryKey: ['chapter-items'] });
  }

  const save = useMutation({
    mutationFn: async () => {
      const itemNumber = form.item_number.trim();
      const itemTitle = form.title.trim();
      const unit = form.unit.trim();
      const rateRaw = form.rate.trim();
      if (!itemNumber) throw new Error('Item number is required');
      if (!itemTitle) throw new Error('Item title is required');
      if (!unit) throw new Error('Unit is required');
      if (!rateRaw) throw new Error('Rate is required');
      const rate = Number(rateRaw);
      if (!Number.isFinite(rate) || rate < 0) throw new Error('Rate must be a number, 0 or higher');

      const sortOrder = editing
        ? editing.sort_order
        : (ordered.reduce((max, item) => Math.max(max, item.sort_order), 0) ?? 0) + 1;

      if (editing) {
        return chapterItemsService.update(editing.id, {
          chapter_id: chapterId,
          item_number: itemNumber,
          title: itemTitle,
          unit,
          rate,
          description: form.description.trim(),
          sort_order: sortOrder,
          data_version: Math.max(editing.data_version || 1, 1),
        });
      }
      return chapterItemsService.create({
        chapter_id: chapterId,
        item_number: itemNumber,
        title: itemTitle,
        unit,
        rate,
        description: form.description.trim() || undefined,
        sort_order: sortOrder,
        data_version: 1,
      });
    },
    onSuccess: async (result) => {
      const wasEditing = Boolean(editing);
      resetForm();
      await refresh();
      toast(writeSuccessMessage(result, wasEditing ? 'Item updated' : 'Item added'));
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  const remove = useMutation({
    mutationFn: (id: string) => chapterItemsService.remove(id),
    onSuccess: async (_result, id) => {
      if (editing?.id === id) resetForm();
      await refresh();
      toast(writeSuccessMessage(undefined, 'Item deleted'));
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  async function startEdit(item: ChapterItem) {
    try {
      const fresh = await chapterItemsService.get(item.id, true);
      setEditing(fresh);
      setForm(formFromItem(fresh));
      window.scrollTo({ top: 0 });
    } catch (error) {
      toast(getErrorMessage(error), 'error');
    }
  }

  function startClone(item: ChapterItem) {
    setEditing(null);
    setForm({
      ...formFromItem(item),
      item_number: `${item.item_number}-copy`,
    });
    window.scrollTo({ top: 0 });
  }

  async function persistOrder(next: ChapterItem[]) {
    setOrdered(next);
    setReordering(true);
    try {
      await Promise.all(
        next.map((item, index) =>
          item.sort_order === index
            ? Promise.resolve(null)
            : chapterItemsService.update(item.id, {
                sort_order: index,
                data_version: Math.max(item.data_version || 1, 1),
              }),
        ),
      );
      await refresh();
    } catch (error) {
      toast(getErrorMessage(error), 'error');
      await refresh();
    } finally {
      setReordering(false);
    }
  }

  function moveItem(fromId: string, toId: string) {
    if (fromId === toId) return;
    const fromIndex = ordered.findIndex((item) => item.id === fromId);
    const toIndex = ordered.findIndex((item) => item.id === toId);
    if (fromIndex < 0 || toIndex < 0) return;
    const next = [...ordered];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    void persistOrder(next);
  }

  const canSubmit = Boolean(
    form.item_number.trim() && form.title.trim() && form.unit.trim() && form.rate.trim(),
  );
  const categoryName = category?.name ?? chapter.data?.project_category_name ?? 'SOR';
  const chapterNumber = chapter.data?.chapter_number ?? '';

  if (status === 'loading' || categories.isLoading) {
    return (
      <div className="grid min-h-[50vh] place-items-center text-sm font-semibold text-muted">
        <span className="inline-flex items-center gap-2">
          <Spinner />
          Loading chapter items
        </span>
      </div>
    );
  }

  return (
    <Container wide className="py-6 sm:py-8">
      <div>
        <Breadcrumbs
          items={[
            { label: categoryName, to: `/sors/${slug}` },
            { label: title },
          ]}
        />
        <SorPager
          previous={
            previousChapter
              ? {
                  to: `/sors/${slug}/chapters/${previousChapter.id}`,
                  label: `${previousChapter.chapter_number} ${previousChapter.title}`,
                }
              : null
          }
          next={
            nextChapter
              ? {
                  to: `/sors/${slug}/chapters/${nextChapter.id}`,
                  label: `${nextChapter.title} ${nextChapter.chapter_number}`,
                }
              : null
          }
        />
      </div>

      <QueryState
        isLoading={chapter.isLoading}
        isError={chapter.isError}
        error={chapter.error}
        onRetry={() => void chapter.refetch()}
      >
        {chapter.data ? (
          <>
            {planAccess.isSectionLocked('chapter_items') ? (
              <SectionLockNote section="chapter_items" />
            ) : null}
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <span className="inline-flex rounded-full bg-navy px-3 py-1 text-xs font-bold text-white">
                {chapterNumber}
              </span>
              <h1 className="text-2xl font-extrabold tracking-tight text-navy sm:text-3xl">
                {chapter.data.title}
              </h1>
            </div>

            {(canCreateItems || (editing && canEditItems)) ? (
              <form
                className="mt-5 rounded-xl border border-line bg-white p-4 shadow-sm sm:p-5"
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
                  {editing ? 'Edit item' : 'Add an item'}
                </h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <label className="block text-xs font-semibold text-ink">
                    Item number *
                    <input
                      className={fieldClass}
                      value={form.item_number}
                      maxLength={100}
                      required
                      placeholder="e.g. 1.1"
                      onChange={(event) => setForm({ ...form, item_number: event.target.value })}
                    />
                  </label>
                  <label className="block text-xs font-semibold text-ink sm:col-span-1 xl:col-span-1">
                    Item title *
                    <input
                      className={fieldClass}
                      value={form.title}
                      maxLength={500}
                      required
                      placeholder="e.g. Earthwork in excavation"
                      onChange={(event) => setForm({ ...form, title: event.target.value })}
                    />
                  </label>
                  <label className="block text-xs font-semibold text-ink">
                    Unit *
                    <input
                      className={fieldClass}
                      value={form.unit}
                      maxLength={50}
                      required
                      placeholder="e.g. Cum"
                      onChange={(event) => setForm({ ...form, unit: event.target.value })}
                    />
                  </label>
                  <label className="block text-xs font-semibold text-ink">
                    Rate *
                    <input
                      className={fieldClass}
                      value={form.rate}
                      inputMode="decimal"
                      required
                      placeholder="0"
                      onChange={(event) => setForm({ ...form, rate: event.target.value })}
                    />
                  </label>
                </div>
                <label className="mt-3 block text-xs font-semibold text-ink">
                  Description
                  <textarea
                    className="mt-1 min-h-24 w-full rounded-md border border-line bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
                    value={form.description}
                    maxLength={20000}
                    placeholder="Any additional details about this item..."
                    onChange={(event) => setForm({ ...form, description: event.target.value })}
                  />
                </label>
                <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
                  {editing ? (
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
                    {save.isPending ? 'Saving…' : editing ? 'Save item' : 'Add item'}
                  </button>
                </div>
              </form>
            ) : null}

            <section className="mt-5 overflow-hidden rounded-xl border border-line bg-white shadow-sm">
              <div className="flex flex-col gap-2 border-b border-line px-3 py-2.5 sm:flex-row sm:items-center">
                <h2 className="text-sm font-bold text-navy">All items</h2>
                <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
                  <button
                    type="button"
                    className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-line bg-white px-2.5 text-xs font-semibold text-ink hover:bg-slate-50"
                    onClick={() => setFilterOpen((open) => !open)}
                  >
                    <Filter size={14} />
                    Filter
                  </button>
                  <label className="relative block w-full sm:max-w-md">
                    <Search
                      size={14}
                      aria-hidden="true"
                      className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted"
                    />
                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search by item number, title, description, unit, rate..."
                      aria-label="Search items"
                      className="h-8 w-full rounded-md border border-line bg-white py-1.5 pl-8 pr-3 text-sm outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
                    />
                  </label>
                </div>
              </div>
              {filterOpen ? (
                <div className="border-b border-line bg-slate-50 px-3 py-2 text-xs text-muted">
                  Search filters item number, title, description, unit, rate, and added by.
                </div>
              ) : null}

              <QueryState
                isLoading={items.isLoading}
                isError={items.isError}
                error={items.error}
                onRetry={() => void items.refetch()}
              >
                {rows.length ? (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[56rem] text-left text-sm">
                      <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wide text-muted">
                        <tr>
                          {canEditItems ? <th className="w-10 px-2 py-3" /> : null}
                          <th className="whitespace-nowrap px-3 py-3">Item #</th>
                          <th className="px-3 py-3">Title</th>
                          <th className="px-3 py-3">Description</th>
                          <th className="whitespace-nowrap px-3 py-3">Unit</th>
                          <th className="whitespace-nowrap px-3 py-3">Rate</th>
                          {admin ? (
                            <th className="whitespace-nowrap px-3 py-3">Added by</th>
                          ) : null}
                          <th className="whitespace-nowrap px-3 py-3">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((item) => {
                          const isDragging = dragId === item.id;
                          const isOver = overId === item.id && dragId !== item.id;
                          return (
                            <tr
                              key={item.id}
                              draggable={canEditItems && !reordering && !search.trim()}
                              onClick={() => openItem(item)}
                              onDragStart={(event) => {
                                if (!canEditItems || !dragAllowed.current) {
                                  event.preventDefault();
                                  return;
                                }
                                setDragId(item.id);
                                event.dataTransfer.effectAllowed = 'move';
                                event.dataTransfer.setData('text/plain', item.id);
                              }}
                              onDragOver={(event) => {
                                if (!canEditItems) return;
                                event.preventDefault();
                                event.dataTransfer.dropEffect = 'move';
                                if (overId !== item.id) setOverId(item.id);
                              }}
                              onDragLeave={() => {
                                if (overId === item.id) setOverId(null);
                              }}
                              onDrop={(event) => {
                                if (!canEditItems) return;
                                event.preventDefault();
                                const fromId = event.dataTransfer.getData('text/plain') || dragId;
                                dragAllowed.current = false;
                                setOverId(null);
                                setDragId(null);
                                if (fromId) moveItem(fromId, item.id);
                              }}
                              onDragEnd={() => {
                                dragAllowed.current = false;
                                setDragId(null);
                                setOverId(null);
                              }}
                              className={cn(
                                'cursor-pointer border-t border-line align-top hover:bg-slate-50',
                                isDragging && 'opacity-40',
                                isOver && 'bg-brand/5',
                              )}
                            >
                              {canEditItems ? (
                                <td
                                  className="px-2 py-3"
                                  onClick={(event) => event.stopPropagation()}
                                >
                                  <span
                                    role="button"
                                    tabIndex={0}
                                    aria-label={`Drag to reorder ${item.item_number}`}
                                    className="inline-flex cursor-grab touch-none text-slate-300 hover:text-slate-500 active:cursor-grabbing"
                                    onMouseDown={() => {
                                      dragAllowed.current = true;
                                    }}
                                    onTouchStart={() => {
                                      dragAllowed.current = true;
                                    }}
                                  >
                                    <GripVertical size={16} />
                                  </span>
                                </td>
                              ) : null}
                              <td className="whitespace-nowrap px-3 py-3 font-semibold text-ink">
                                {item.item_number}
                              </td>
                              <td className="min-w-48 px-3 py-3 font-semibold text-brand">
                                <span className="inline-flex items-center gap-2">
                                  {item.title}
                                  {item.locked ? <LockedMark /> : null}
                                </span>
                              </td>
                              <td className="min-w-72 px-3 py-3 text-muted">
                                {item.locked ? '—' : <InlineRichText value={item.description} />}
                              </td>
                              <td className="whitespace-nowrap px-3 py-3">
                                {item.unit?.trim() || '—'}
                              </td>
                              <td className="whitespace-nowrap px-3 py-3 font-medium">
                                {item.locked ? '—' : formatRate(item.rate)}
                              </td>
                              {admin ? (
                                <td className="whitespace-nowrap px-3 py-3 text-muted">
                                  {item.added_by_name?.trim() || '—'}
                                </td>
                              ) : null}
                              <td className="px-3 py-3" onClick={(event) => event.stopPropagation()}>
                                <div className="flex items-center gap-1">
                                  {item.locked ? (
                                    <LockedBuyButton
                                      title={`${item.item_number} ${item.title}`}
                                      section="chapter_items"
                                      plans={item.plans ?? []}
                                      onOpen={locked.showLocked}
                                    />
                                  ) : (
                                    <button
                                      type="button"
                                      aria-label={`View ${item.item_number}`}
                                      className="grid h-8 w-8 place-items-center rounded-lg text-brand hover:bg-blue-50"
                                      onClick={() => openItem(item)}
                                    >
                                      <Eye size={15} />
                                    </button>
                                  )}
                                  {canManageDetails ? (
                                      <button
                                        type="button"
                                        aria-label={`Manage tests for ${item.item_number}`}
                                        title="Manage quality control tests"
                                        className="grid h-8 w-8 place-items-center rounded-lg text-emerald-700 hover:bg-emerald-50"
                                        onClick={() => {
                                          const href = `/sors/${slug}/chapters/${chapterId}/items/${item.id}?edit=1`;
                                          if (!requireLogin(href)) return;
                                          navigate(href);
                                        }}
                                      >
                                        <FlaskConical size={15} />
                                      </button>
                                  ) : null}
                                  {canEditItems ? (
                                      <button
                                        type="button"
                                        aria-label={`Edit ${item.item_number}`}
                                        className="grid h-8 w-8 place-items-center rounded-lg text-brand hover:bg-blue-50"
                                        onClick={() => void startEdit(item)}
                                      >
                                        <Pencil size={15} />
                                      </button>
                                  ) : null}
                                  {canCreateItems ? (
                                      <button
                                        type="button"
                                        aria-label={`Copy ${item.item_number}`}
                                        className="grid h-8 w-8 place-items-center rounded-lg text-brand hover:bg-blue-50"
                                        onClick={() => startClone(item)}
                                      >
                                        <Copy size={15} />
                                      </button>
                                  ) : null}
                                  {canDeleteItems ? (
                                      <button
                                        type="button"
                                        aria-label={`Delete ${item.item_number}`}
                                        className="grid h-8 w-8 place-items-center rounded-lg text-rose-600 hover:bg-rose-50"
                                        disabled={remove.isPending}
                                        onClick={() => {
                                          const confirmed = window.confirm(
                                            `Delete item ${item.item_number} "${item.title}"?`,
                                          );
                                          if (confirmed) remove.mutate(item.id);
                                        }}
                                      >
                                        <Trash2 size={15} />
                                      </button>
                                  ) : null}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="px-4 py-12">
                    <EmptyState
                      title={search.trim() ? 'No items match' : 'No items yet'}
                      body={
                        search.trim()
                          ? 'Try another item number, title, description, unit, or rate.'
                          : 'Items will appear here once they are added to this chapter.'
                      }
                    />
                  </div>
                )}
              </QueryState>
            </section>
          </>
        ) : null}
      </QueryState>
      <LoginRequiredDialog open={loginOpen} next={loginNext} onClose={closeLogin} />
      <LockedContentDialog prompt={locked.prompt} onClose={locked.closeLocked} />
    </Container>
  );
}
