import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Pencil, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { LoginRequiredDialog } from '@/components/auth/login-required-dialog';
import { Breadcrumbs, Container } from '@/components/layout/page';
import { SorPager } from '@/components/sor/sor-pager';
import {
  ChapterItemTestsEditor,
  draftsFromGrouped,
  draftsToReplaceRows,
  type DraftChapterItemTest,
} from '@/components/sor/chapter-item-tests-editor';
import { ChapterItemTestsView } from '@/components/sor/chapter-item-tests-view';
import { QueryState } from '@/components/ui/query-state';
import { RichText } from '@/components/ui/rich-text';
import { RichTextEditor } from '@/components/ui/rich-text-editor';
import { Spinner } from '@/components/ui/spinner';
import {
  useChapter,
  useChapterItem,
  useChapterItems,
  useAcceptanceCriteria,
  useChapterItemTestsGrouped,
  useMasterTests,
  useProjectCategories,
  useTestLookups,
} from '@/hooks/queries';
import { useAuth } from '@/hooks/use-auth';
import { usePermissions } from '@/hooks/use-permissions';
import { useLoginRequired } from '@/hooks/use-login-required';
import { usePageTitle } from '@/hooks/use-page-title';
import { useToast } from '@/hooks/use-toast';
import { getErrorMessage } from '@/lib/errors';
import { CHAPTER_ITEM_DETAIL_WRITE_PERMS, PERM } from '@/lib/permissions';
import { writeSuccessMessage } from '@/lib/writes';
import { chapterItemTestsService } from '@/services/chapter-item-tests.service';
import { chapterItemsService } from '@/services/chapter-items.service';

function formatRate(value?: number | null): string {
  if (value == null || Number.isNaN(value)) return '—';
  return `₹${value.toLocaleString('en-IN')}`;
}

function toEditorHtml(value?: string | null): string {
  const text = value?.trim() ?? '';
  if (!text) return '';
  if (/<\/?[a-z][\s\S]*>/i.test(text)) return text;
  return text
    .split(/\n+/)
    .map((line) => `<p>${line.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>`)
    .join('');
}

export function ChapterItemDetailPage() {
  const { slug = '', chapterId = '', itemId = '' } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { status } = useAuth();
  const signedIn = status === 'authenticated';
  const { can, canAny } = usePermissions();
  const canEditDetails = can(PERM.chapterItemDetailsEdit) || can(PERM.chapterItemDetailsCreate);
  const canDeleteItem = can(PERM.chapterItemsDelete);
  const admin = canAny(CHAPTER_ITEM_DETAIL_WRITE_PERMS) || canDeleteItem;
  const { loginOpen, loginNext, closeLogin, openLogin } = useLoginRequired();
  const toast = useToast();
  const client = useQueryClient();
  const categories = useProjectCategories();
  const category = categories.data?.find((item) => item.slug === slug);
  const ready = signedIn;
  const chapter = useChapter(ready && Boolean(chapterId), admin, chapterId);
  const itemQuery = useChapterItem(ready && Boolean(itemId), admin, itemId);
  const items = useChapterItems(ready && Boolean(chapterId), admin, chapterId);
  const testsGrouped = useChapterItemTestsGrouped(ready && Boolean(itemId), admin, itemId);
  const masterTests = useMasterTests(admin, true);
  const lookups = useTestLookups(admin);
  const criteria = useAcceptanceCriteria(signedIn, admin);
  const [editing, setEditing] = useState(params.get('edit') === '1' && admin);
  const [scope, setScope] = useState('');
  const [tips, setTips] = useState('');
  const [materials, setMaterials] = useState<string[]>([]);
  const [operations, setOperations] = useState<string[]>([]);
  const [testRows, setTestRows] = useState<DraftChapterItemTest[]>([]);

  const item = itemQuery.data;
  usePageTitle(item ? `${item.item_number} ${item.title}` : 'Chapter item');

  useEffect(() => {
    if (!item) return;
    setScope(toEditorHtml(item.scope));
    setTips(toEditorHtml(item.tips_and_tricks));
    setMaterials(item.material ?? []);
    setOperations(
      item.construction_operations?.length
        ? item.construction_operations
        : item.construction_operation
          ? [item.construction_operation]
          : [],
    );
  }, [item]);

  useEffect(() => {
    if (!testsGrouped.data) return;
    setTestRows(draftsFromGrouped(testsGrouped.data.groups));
  }, [testsGrouped.data]);

  useEffect(() => {
    if (params.get('edit') === '1' && admin) setEditing(true);
  }, [params, admin]);

  const previousItem = useMemo(() => {
    const list = items.data ?? [];
    const index = list.findIndex((row) => row.id === itemId);
    if (index <= 0) return null;
    return list[index - 1];
  }, [items.data, itemId]);

  const nextItem = useMemo(() => {
    const list = items.data ?? [];
    const index = list.findIndex((row) => row.id === itemId);
    if (index < 0 || index >= list.length - 1) return null;
    return list[index + 1];
  }, [items.data, itemId]);

  const materialOptions = useMemo(
    () => (lookups.data?.materials ?? []).map((row) => row.name).filter(Boolean),
    [lookups.data?.materials],
  );
  const operationOptions = useMemo(
    () => (lookups.data?.operations ?? []).map((row) => row.name).filter(Boolean),
    [lookups.data?.operations],
  );

  const viewGroups = useMemo(() => {
    if (testsGrouped.data?.groups?.length) return testsGrouped.data.groups;
    if (!item?.tests?.length) return [];
    const map = new Map<string, typeof item.tests>();
    for (const test of item.tests) {
      const key = test.group_value?.trim() || 'Ungrouped';
      const list = map.get(key) ?? [];
      list.push(test);
      map.set(key, list);
    }
    return [...map.entries()].map(([group_value, tests]) => ({ group_value, tests }));
  }, [testsGrouped.data, item?.tests]);

  async function refresh() {
    await Promise.all([
      client.invalidateQueries({ queryKey: ['chapter-item'] }),
      client.invalidateQueries({ queryKey: ['chapter-items'] }),
      client.invalidateQueries({ queryKey: ['chapter-item-tests'] }),
    ]);
  }

  const save = useMutation({
    mutationFn: async () => {
      if (!item) throw new Error('Item not loaded');
      await chapterItemsService.update(item.id, {
        scope: scope.trim() || '',
        tips_and_tricks: tips.trim() || '',
        material: materials,
        construction_operations: operations,
        construction_operation: operations[0] ?? '',
        data_version: Math.max(item.data_version || 1, 1),
      });
      return chapterItemTestsService.replace(item.id, draftsToReplaceRows(testRows));
    },
    onSuccess: async () => {
      await refresh();
      setEditing(false);
      toast(writeSuccessMessage(undefined, 'Details saved'));
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  const remove = useMutation({
    mutationFn: (id: string) => chapterItemsService.remove(id),
    onSuccess: async () => {
      await refresh();
      toast('Item deleted');
      navigate(`/sors/${slug}/chapters/${chapterId}`);
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  function resetDraftFromServer() {
    if (!item) return;
    setScope(toEditorHtml(item.scope));
    setTips(toEditorHtml(item.tips_and_tricks));
    setMaterials(item.material ?? []);
    setOperations(
      item.construction_operations?.length
        ? item.construction_operations
        : item.construction_operation
          ? [item.construction_operation]
          : [],
    );
    setTestRows(draftsFromGrouped(testsGrouped.data?.groups ?? []));
  }

  const categoryName = category?.name ?? chapter.data?.project_category_name ?? 'SOR';
  const chapterTitle = chapter.data?.title ?? item?.chapter_title ?? 'Chapter';
  const itemHref = `/sors/${slug}/chapters/${chapterId}/items/${itemId}`;

  useEffect(() => {
    if (status === 'anonymous') openLogin(itemHref);
  }, [status, itemHref, openLogin]);

  if (status === 'loading') {
    return (
      <div className="grid min-h-[50vh] place-items-center text-sm font-semibold text-muted">
        <span className="inline-flex items-center gap-2">
          <Spinner />
          Loading item
        </span>
      </div>
    );
  }

  if (!signedIn) {
    return (
      <Container wide className="py-10">
        <h1 className="text-xl font-extrabold text-navy">Log in to continue</h1>
        <p className="mt-2 text-sm text-muted">
          This item is available after you sign in. Log in or create an account to view it.
        </p>
        <button
          type="button"
          className="mt-4 text-sm font-semibold text-brand hover:underline"
          onClick={() => openLogin(itemHref)}
        >
          Log in to view this item
        </button>
        <LoginRequiredDialog
          open={loginOpen}
          next={loginNext || itemHref}
          onClose={closeLogin}
        />
      </Container>
    );
  }

  return (
    <Container wide className="py-6 sm:py-8">
      <div>
        <Breadcrumbs
          items={[
            { label: categoryName, to: `/sors/${slug}` },
            { label: chapterTitle, to: `/sors/${slug}/chapters/${chapterId}` },
            { label: item?.title ?? 'Item' },
          ]}
        />
        <SorPager
          previous={
            previousItem
              ? {
                  to: `/sors/${slug}/chapters/${chapterId}/items/${previousItem.id}`,
                  label: `${previousItem.item_number} ${previousItem.title}`,
                }
              : null
          }
          next={
            nextItem
              ? {
                  to: `/sors/${slug}/chapters/${chapterId}/items/${nextItem.id}`,
                  label: `${nextItem.title} ${nextItem.item_number}`,
                }
              : null
          }
        />
      </div>

      <QueryState
        isLoading={itemQuery.isLoading || chapter.isLoading}
        isError={itemQuery.isError}
        error={itemQuery.error}
        onRetry={() => void itemQuery.refetch()}
      >
        {item ? (
          <div className="mt-4 rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex min-w-0 flex-wrap items-center gap-3">
                <span className="inline-flex rounded-full bg-navy px-3 py-1 text-xs font-bold text-white">
                  Item {item.item_number}
                </span>
                <h1 className="text-xl font-extrabold tracking-tight text-navy sm:text-2xl">
                  {item.title}
                </h1>
              </div>
              {!editing && (canDeleteItem || canEditDetails) ? (
                <div className="flex items-center gap-2">
                  {canDeleteItem ? (
                  <button
                    type="button"
                    aria-label="Delete item"
                    className="grid h-9 w-9 place-items-center rounded-md text-rose-600 hover:bg-rose-50"
                    disabled={remove.isPending}
                    onClick={() => {
                      const confirmed = window.confirm(
                        `Delete item ${item.item_number} "${item.title}"?`,
                      );
                      if (confirmed) remove.mutate(item.id);
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                  ) : null}
                  {canEditDetails ? (
                  <button
                    type="button"
                    className="inline-flex h-9 items-center gap-1.5 rounded-md border border-brand px-3 text-sm font-semibold text-brand hover:bg-blue-50"
                    onClick={() => setEditing(true)}
                  >
                    <Pencil size={15} />
                    Edit
                  </button>
                  ) : null}
                </div>
              ) : null}
            </div>

            <section className="mt-5 rounded-xl border border-orange-200 bg-orange-50/80 p-4 sm:p-5">
              <span className="inline-flex rounded-md bg-orange-500 px-2.5 py-1 text-xs font-bold text-white">
                Item Details
              </span>
              <p className="mt-3 text-sm font-semibold text-ink">
                Unit: {item.unit?.trim() || '—'} · Rate: {formatRate(item.rate)}
              </p>
              <div className="mt-3">
                <RichText value={item.description} />
              </div>
            </section>

            {!editing ? (
              <>
                {item.scope?.trim() ? (
                  <section className="mt-4 rounded-xl border border-sky-200 bg-sky-50/80 p-4 sm:p-5">
                    <span className="inline-flex rounded-md bg-sky-600 px-2.5 py-1 text-xs font-bold text-white">
                      Editor&apos;s Note
                    </span>
                    <div className="mt-3">
                      <RichText value={item.scope} />
                    </div>
                  </section>
                ) : null}

                <ChapterItemTestsView
                  groups={viewGroups}
                  materials={item.material ?? []}
                  operations={
                    item.construction_operations?.length
                      ? item.construction_operations
                      : item.construction_operation
                        ? [item.construction_operation]
                        : []
                  }
                  detailsLocked={!signedIn}
                  loginHref={`/login?next=${encodeURIComponent(`/sors/${slug}/chapters/${chapterId}/items/${itemId}`)}`}
                  criteria={criteria.data ?? []}
                  admin={admin}
                />

                {item.tips_and_tricks?.trim() ? (
                  <section className="mt-4 rounded-xl border border-violet-200 bg-violet-50/70 p-4 sm:p-5">
                    <span className="inline-flex rounded-md bg-violet-600 px-2.5 py-1 text-xs font-bold text-white">
                      Tips and Tricks
                    </span>
                    <div className="mt-3">
                      <RichText value={item.tips_and_tricks} />
                    </div>
                  </section>
                ) : null}
              </>
            ) : (
              <form
                className="mt-4 space-y-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  save.mutate();
                }}
              >
                <section className="overflow-hidden rounded-xl border border-line">
                  <div className="bg-sky-600 px-4 py-2.5 text-sm font-bold text-white">
                    Editor&apos;s Note
                  </div>
                  <div className="bg-white p-3 sm:p-4">
                    <RichTextEditor
                      value={scope}
                      onChange={setScope}
                      placeholder="Add an editor's note..."
                    />
                  </div>
                </section>

                <ChapterItemTestsEditor
                  materials={materials}
                  operations={operations}
                  materialOptions={materialOptions}
                  operationOptions={operationOptions}
                  rows={testRows}
                  masterTests={masterTests.data ?? []}
                  onMaterialsChange={setMaterials}
                  onOperationsChange={setOperations}
                  onRowsChange={setTestRows}
                />

                <section className="overflow-hidden rounded-xl border border-line">
                  <div className="bg-violet-600 px-4 py-2.5 text-sm font-bold text-white">
                    Tips and Tricks
                  </div>
                  <div className="bg-white p-3 sm:p-4">
                    <RichTextEditor
                      value={tips}
                      onChange={setTips}
                      placeholder="Add tips and tricks..."
                    />
                  </div>
                </section>

                <div className="flex flex-wrap items-center justify-end gap-3">
                  <button
                    type="button"
                    className="h-9 rounded-md border border-brand px-4 text-sm font-semibold text-brand hover:bg-blue-50"
                    onClick={() => {
                      setEditing(false);
                      resetDraftFromServer();
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={save.isPending}
                    className="h-9 rounded-md bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
                  >
                    {save.isPending ? 'Saving…' : 'Save details'}
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : null}
      </QueryState>
    </Container>
  );
}
