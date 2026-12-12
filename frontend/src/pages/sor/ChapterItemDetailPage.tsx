import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Breadcrumbs, Container } from '@/components/layout/page';
import { QueryState } from '@/components/ui/query-state';
import { RichTextEditor } from '@/components/ui/rich-text-editor';
import { Spinner } from '@/components/ui/spinner';
import {
  useChapter,
  useChapterItem,
  useChapterItems,
  useProjectCategories,
  useTestLookups,
} from '@/hooks/queries';
import { useAuth } from '@/hooks/use-auth';
import { usePageTitle } from '@/hooks/use-page-title';
import { useToast } from '@/hooks/use-toast';
import { getErrorMessage } from '@/lib/errors';
import { sanitizeHtml } from '@/lib/sanitize-html';
import { isAdmin } from '@/lib/roles';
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

function HtmlOrText({ value }: { value?: string | null }) {
  const text = value?.trim() ?? '';
  if (!text) return <p className="text-sm text-muted">—</p>;
  if (/<\/?[a-z][\s\S]*>/i.test(text)) {
    return (
      <div
        className="prose prose-sm max-w-none text-ink [&_a]:text-brand [&_p]:my-2 [&_p]:leading-6"
        dangerouslySetInnerHTML={{ __html: sanitizeHtml(text) }}
      />
    );
  }
  return <p className="whitespace-pre-wrap text-sm leading-6 text-ink">{text}</p>;
}

export function ChapterItemDetailPage() {
  const { slug = '', chapterId = '', itemId = '' } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user, status } = useAuth();
  const signedIn = status === 'authenticated';
  const admin = signedIn && isAdmin(user?.role);
  const toast = useToast();
  const client = useQueryClient();
  const categories = useProjectCategories();
  const category = categories.data?.find((item) => item.slug === slug);
  const chapter = useChapter(signedIn && Boolean(chapterId), admin, chapterId);
  const itemQuery = useChapterItem(signedIn && Boolean(itemId), admin, itemId);
  const items = useChapterItems(signedIn && Boolean(chapterId), admin, chapterId);
  const lookups = useTestLookups(admin);
  const [editing, setEditing] = useState(params.get('edit') === '1' && admin);
  const [scope, setScope] = useState('');
  const [tips, setTips] = useState('');
  const [materials, setMaterials] = useState<string[]>([]);
  const [operations, setOperations] = useState<string[]>([]);
  const [materialPick, setMaterialPick] = useState('');
  const [operationPick, setOperationPick] = useState('');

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
    if (params.get('edit') === '1' && admin) setEditing(true);
  }, [params, admin]);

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

  async function refresh() {
    await Promise.all([
      client.invalidateQueries({ queryKey: ['chapter-item'] }),
      client.invalidateQueries({ queryKey: ['chapter-items'] }),
    ]);
  }

  const save = useMutation({
    mutationFn: async () => {
      if (!item) throw new Error('Item not loaded');
      return chapterItemsService.update(item.id, {
        scope: scope.trim() || '',
        tips_and_tricks: tips.trim() || '',
        material: materials,
        construction_operations: operations,
        construction_operation: operations[0] ?? '',
        data_version: Math.max(item.data_version || 1, 1),
      });
    },
    onSuccess: async () => {
      await refresh();
      setEditing(false);
      toast('Details saved');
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

  function addMaterial() {
    const name = materialPick.trim();
    if (!name) return;
    if (!materials.includes(name)) setMaterials([...materials, name]);
    setMaterialPick('');
  }

  function addOperation() {
    const name = operationPick.trim();
    if (!name) return;
    if (!operations.includes(name)) setOperations([...operations, name]);
    setOperationPick('');
  }

  const categoryName = category?.name ?? chapter.data?.project_category_name ?? 'SOR';
  const chapterTitle = chapter.data?.title ?? item?.chapter_title ?? 'Chapter';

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
      <Container className="py-8">
        <div className="rounded-xl border border-line bg-white px-6 py-12 text-center shadow-sm">
          <h2 className="text-lg font-bold text-navy">Log in to see this item</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
            Sign in first to view chapter item details.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Link
              to={`/login?next=${encodeURIComponent(`/sors/${slug}/chapters/${chapterId}/items/${itemId}`)}`}
              className="inline-flex h-9 items-center rounded-md bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark"
            >
              Log in
            </Link>
            <Link
              to="/register"
              className="inline-flex h-9 items-center rounded-md border border-line bg-white px-4 text-sm font-semibold text-ink hover:bg-slate-50"
            >
              Sign up
            </Link>
          </div>
        </div>
      </Container>
    );
  }

  return (
    <Container className="py-6 sm:py-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <Breadcrumbs
          items={[
            { label: 'Home', to: '/' },
            { label: categoryName, to: `/sors/${slug}` },
            { label: chapterTitle, to: `/sors/${slug}/chapters/${chapterId}` },
            { label: item?.title ?? 'Item' },
          ]}
        />
        {nextItem ? (
          <Link
            to={`/sors/${slug}/chapters/${chapterId}/items/${nextItem.id}`}
            className="shrink-0 text-sm font-semibold text-brand hover:underline"
          >
            {nextItem.title} {nextItem.item_number} &gt;
          </Link>
        ) : null}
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
              {admin && !editing ? (
                <div className="flex items-center gap-2">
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
                  <button
                    type="button"
                    className="inline-flex h-9 items-center gap-1.5 rounded-md border border-brand px-3 text-sm font-semibold text-brand hover:bg-blue-50"
                    onClick={() => setEditing(true)}
                  >
                    <Pencil size={15} />
                    Edit
                  </button>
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
                <HtmlOrText value={item.description} />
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
                      <HtmlOrText value={item.scope} />
                    </div>
                  </section>
                ) : null}

                {(materials.length > 0 || operations.length > 0) && (
                  <section className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 sm:p-5">
                    <span className="inline-flex rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white">
                      Quality Control Tests
                    </span>
                    {materials.length ? (
                      <div className="mt-3">
                        <p className="text-xs font-bold uppercase tracking-wide text-muted">
                          Material
                        </p>
                        <ul className="mt-2 flex flex-wrap gap-2">
                          {materials.map((name) => (
                            <li
                              key={name}
                              className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-ink ring-1 ring-emerald-200"
                            >
                              {name}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                    {operations.length ? (
                      <div className="mt-3">
                        <p className="text-xs font-bold uppercase tracking-wide text-muted">
                          Construction operation
                        </p>
                        <ul className="mt-2 flex flex-wrap gap-2">
                          {operations.map((name) => (
                            <li
                              key={name}
                              className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-ink ring-1 ring-emerald-200"
                            >
                              {name}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </section>
                )}

                {item.tips_and_tricks?.trim() ? (
                  <section className="mt-4 rounded-xl border border-violet-200 bg-violet-50/70 p-4 sm:p-5">
                    <span className="inline-flex rounded-md bg-violet-600 px-2.5 py-1 text-xs font-bold text-white">
                      Tips and Tricks
                    </span>
                    <div className="mt-3">
                      <HtmlOrText value={item.tips_and_tricks} />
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

                <section className="overflow-hidden rounded-xl border border-line">
                  <div className="bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white">
                    Quality Control Tests
                  </div>
                  <div className="space-y-4 bg-white p-3 sm:p-4">
                    <p className="text-xs leading-5 text-muted">
                      Tip: In Frequency, Reference, Acceptance criteria, or Remark, wrap text as{' '}
                      {'[<label>|<acceptance criteria name>]'} to turn it into a link.
                    </p>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-muted">
                        Material
                      </p>
                      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                        <select
                          value={materialPick}
                          onChange={(event) => setMaterialPick(event.target.value)}
                          className="h-10 w-full rounded-md border border-line bg-white px-3 text-sm outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
                        >
                          <option value="">Select material...</option>
                          {materialOptions.map((name) => (
                            <option key={name} value={name}>
                              {name}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="inline-flex h-10 items-center justify-center gap-1 rounded-md border border-line px-3 text-sm font-semibold text-ink hover:bg-slate-50"
                          onClick={addMaterial}
                        >
                          <Plus size={15} />
                          Add
                        </button>
                      </div>
                      {materials.length ? (
                        <ul className="mt-3 flex flex-wrap gap-2">
                          {materials.map((name) => (
                            <li
                              key={name}
                              className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-900"
                            >
                              {name}
                              <button
                                type="button"
                                aria-label={`Remove ${name}`}
                                className="grid h-5 w-5 place-items-center rounded-full hover:bg-emerald-100"
                                onClick={() =>
                                  setMaterials(materials.filter((itemName) => itemName !== name))
                                }
                              >
                                <X size={12} />
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-muted">
                        Construction Operation
                      </p>
                      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                        <select
                          value={operationPick}
                          onChange={(event) => setOperationPick(event.target.value)}
                          className="h-10 w-full rounded-md border border-line bg-white px-3 text-sm outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
                        >
                          <option value="">Select construction operation...</option>
                          {operationOptions.map((name) => (
                            <option key={name} value={name}>
                              {name}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="inline-flex h-10 items-center justify-center gap-1 rounded-md border border-line px-3 text-sm font-semibold text-ink hover:bg-slate-50"
                          onClick={addOperation}
                        >
                          <Plus size={15} />
                          Add
                        </button>
                      </div>
                      {operations.length ? (
                        <ul className="mt-3 flex flex-wrap gap-2">
                          {operations.map((name) => (
                            <li
                              key={name}
                              className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-900"
                            >
                              {name}
                              <button
                                type="button"
                                aria-label={`Remove ${name}`}
                                className="grid h-5 w-5 place-items-center rounded-full hover:bg-emerald-100"
                                onClick={() =>
                                  setOperations(operations.filter((itemName) => itemName !== name))
                                }
                              >
                                <X size={12} />
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  </div>
                </section>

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
