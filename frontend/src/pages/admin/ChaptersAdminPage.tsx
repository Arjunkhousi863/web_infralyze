import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Pencil, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { QueryState } from '@/components/ui/query-state';
import { projectCategoryIcon } from '@/config/project-category-icons';
import { useChapters, useProjectCategories } from '@/hooks/queries';
import { usePageTitle } from '@/hooks/use-page-title';
import { usePermissions } from '@/hooks/use-permissions';
import { useToast } from '@/hooks/use-toast';
import { getErrorMessage } from '@/lib/errors';
import { PERM } from '@/lib/permissions';
import { writeSuccessMessage } from '@/lib/writes';
import { chaptersService } from '@/services/chapters.service';
import type { Chapter, ProjectCategory } from '@/types/content';

type FormState = {
  chapter_number: string;
  title: string;
  description: string;
  sort_order: string;
};

const blankForm = (): FormState => ({
  chapter_number: '',
  title: '',
  description: '',
  sort_order: '',
});

function sortedCategories(items: ProjectCategory[]) {
  return [...items].sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
}

export function ChaptersAdminPage() {
  const { categoryId = '' } = useParams();
  const navigate = useNavigate();
  const categories = useProjectCategories();
  const selected = categories.data?.find((item) => item.id === categoryId);
  usePageTitle(selected ? `${selected.name} chapters` : 'Chapters');

  if (!categoryId) {
    return (
      <div>
        <h1 className="text-2xl font-extrabold text-navy">Chapters</h1>
        <p className="mt-1 text-sm leading-6 text-muted">
          Select an SOR first. Chapters are added inside that schedule.
        </p>
        <QueryState
          isLoading={categories.isLoading}
          isError={categories.isError}
          error={categories.error}
          onRetry={() => void categories.refetch()}
        >
          {categories.data?.length ? (
            <ul className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {sortedCategories(categories.data).map((category) => {
                const { Icon } = projectCategoryIcon(category.icon);
                return (
                  <li key={category.id}>
                    <button
                      type="button"
                      className="flex w-full items-start gap-3 rounded-2xl border border-line bg-white p-4 text-left hover:border-brand/40 hover:bg-blue-50/40"
                      onClick={() => navigate(`/admin/chapters/${category.id}`)}
                    >
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-slate-100 text-navy">
                        <Icon size={20} />
                      </span>
                      <span className="min-w-0">
                        <span className="block font-extrabold text-navy">{category.name}</span>
                        <span className="mt-1 block text-sm text-muted">Open chapters</span>
                        {category.coming_soon ? (
                          <span className="mt-2 inline-block">
                            <Badge tone="warning">Coming soon</Badge>
                          </span>
                        ) : null}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-8 text-sm text-muted">
              No SOR categories yet.{' '}
              <Link to="/admin/project-categories" className="font-semibold text-brand hover:underline">
                Add an SOR category
              </Link>{' '}
              before adding chapters.
            </p>
          )}
        </QueryState>
      </div>
    );
  }

  if (categories.isLoading) {
    return <p className="text-sm font-semibold text-muted">Loading SOR…</p>;
  }

  if (!selected) {
    return (
      <div>
        <h1 className="text-2xl font-extrabold text-navy">Chapters</h1>
        <p className="mt-2 text-sm text-muted">That SOR category was not found.</p>
        <Link to="/admin/chapters" className="mt-4 inline-block text-sm font-semibold text-brand hover:underline">
          Select an SOR
        </Link>
      </div>
    );
  }

  return <ChapterManager category={selected} />;
}

function ChapterManager({ category }: { category: ProjectCategory }) {
  const toast = useToast();
  const { can } = usePermissions();
  const canManage = can('chapters.manage');
  const canCreate = can(PERM.chaptersCreate) || canManage;
  const canEdit = can(PERM.chaptersEdit) || canManage;
  const canDelete = can(PERM.chaptersDelete) || canManage;
  const client = useQueryClient();
  const chapters = useChapters(true, true, category.id);
  const [form, setForm] = useState<FormState>(blankForm());
  const [editing, setEditing] = useState<Chapter | null>(null);
  const [search, setSearch] = useState('');

  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return (chapters.data ?? []).filter((chapter) => {
      if (!needle) return true;
      return [chapter.chapter_number, chapter.title, chapter.added_by_name ?? '']
        .join(' ')
        .toLowerCase()
        .includes(needle);
    });
  }, [chapters.data, search]);

  function resetForm() {
    setForm(blankForm());
    setEditing(null);
  }

  async function refresh() {
    await client.invalidateQueries({ queryKey: ['chapters'] });
  }

  const save = useMutation({
    mutationFn: async () => {
      const chapterNumber = form.chapter_number.trim();
      const title = form.title.trim();
      if (!chapterNumber) throw new Error('Chapter number is required');
      if (!title) throw new Error('Title is required');
      const sortOrder = form.sort_order.trim()
        ? Number(form.sort_order)
        : editing
          ? editing.sort_order
          : (chapters.data?.reduce((max, item) => Math.max(max, item.sort_order), 0) ?? 0) + 1;
      if (!Number.isInteger(sortOrder) || sortOrder < 0) {
        throw new Error('Sort order must be a whole number, 0 or higher');
      }
      if (editing) {
        return chaptersService.update(editing.id, {
          project_category_id: category.id,
          chapter_number: chapterNumber,
          title,
          description: form.description.trim(),
          sort_order: sortOrder,
          data_version: Math.max(editing.data_version || 1, 1),
        });
      }
      return chaptersService.create({
        project_category_id: category.id,
        chapter_number: chapterNumber,
        title,
        description: form.description.trim() || undefined,
        sort_order: sortOrder,
        data_version: 1,
      });
    },
    onSuccess: async (result) => {
      const wasEditing = Boolean(editing);
      resetForm();
      await refresh();
      toast(writeSuccessMessage(result, wasEditing ? 'Chapter updated' : 'Chapter added'));
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  const remove = useMutation({
    mutationFn: (id: string) => chaptersService.remove(id),
    onSuccess: async (_result, id) => {
      if (editing?.id === id) resetForm();
      await refresh();
      toast(writeSuccessMessage(undefined, 'Chapter deleted'));
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  async function startEdit(chapter: Chapter) {
    try {
      const fresh = await chaptersService.get(chapter.id, true);
      setEditing(fresh);
      setForm({
        chapter_number: fresh.chapter_number,
        title: fresh.title,
        description: fresh.description ?? '',
        sort_order: String(fresh.sort_order),
      });
      window.scrollTo({ top: 0 });
    } catch (error) {
      toast(getErrorMessage(error), 'error');
    }
  }

  return (
    <div>
      <Link to="/admin/chapters" className="text-sm font-semibold text-brand hover:underline">
        Back to SOR selection
      </Link>
      <h1 className="mt-3 text-2xl font-extrabold text-navy">Chapters</h1>
      <p className="mt-1 text-sm leading-6 text-muted">
        {category.name}. Manage chapters here, then open Items to add chapter items and link quality
        control tests (SORs → Chapters → Items → Tests).
      </p>

      {(canCreate || (editing && canEdit)) ? (
      <form
        className="mt-5 rounded-3xl border border-line bg-white p-5 sm:p-6"
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate();
        }}
      >
        <h2 className="text-lg font-extrabold text-navy">
          {editing ? 'Edit chapter' : 'Add a chapter'}
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-[8rem_1fr_7rem]">
          <label className="block text-sm font-semibold text-ink">
            Chapter number
            <input
              value={form.chapter_number}
              onChange={(event) => setForm({ ...form, chapter_number: event.target.value })}
              placeholder="e.g. 1"
              maxLength={200}
              required
              className="mt-1 h-11 w-full rounded-xl border border-line px-3 text-sm font-normal outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
            />
          </label>
          <label className="block text-sm font-semibold text-ink">
            Title
            <input
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              placeholder="Chapter title"
              maxLength={500}
              required
              className="mt-1 h-11 w-full rounded-xl border border-line px-3 text-sm font-normal outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
            />
          </label>
          <label className="block text-sm font-semibold text-ink">
            Sort order
            <input
              value={form.sort_order}
              onChange={(event) => setForm({ ...form, sort_order: event.target.value })}
              placeholder="Auto"
              inputMode="numeric"
              className="mt-1 h-11 w-full rounded-xl border border-line px-3 text-sm font-normal outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
            />
          </label>
        </div>
        <label className="mt-3 block text-sm font-semibold text-ink">
          Description
          <textarea
            value={form.description}
            onChange={(event) => setForm({ ...form, description: event.target.value })}
            placeholder="Optional description"
            maxLength={10000}
            rows={3}
            className="mt-1 w-full rounded-xl border border-line px-3 py-2 text-sm font-normal outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
          />
        </label>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={save.isPending || !form.chapter_number.trim() || !form.title.trim()}
            className="rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
          >
            {save.isPending ? 'Saving…' : editing ? 'Save chapter' : 'Add chapter'}
          </button>
          {editing ? (
            <button
              type="button"
              className="text-sm font-semibold text-muted hover:text-ink"
              onClick={resetForm}
            >
              Cancel
            </button>
          ) : null}
        </div>
      </form>
      ) : null}

      <div className="mt-5 rounded-3xl border border-line bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-extrabold text-navy">All chapters</h2>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search chapters"
            aria-label="Search chapters"
            className="h-10 w-full rounded-xl border border-line px-3 text-sm outline-none focus:border-brand focus:ring-4 focus:ring-brand/15 sm:max-w-xs"
          />
        </div>
        <QueryState
          isLoading={chapters.isLoading}
          isError={chapters.isError}
          error={chapters.error}
          onRetry={() => void chapters.refetch()}
        >
          {rows.length ? (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[40rem] text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-muted">
                  <tr>
                    <th className="px-3 py-2">Number</th>
                    <th className="px-3 py-2">Title</th>
                    <th className="px-3 py-2">Order</th>
                    <th className="px-3 py-2">Added by</th>
                    <th className="px-3 py-2">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((chapter) => (
                    <tr key={chapter.id} className="border-t border-line align-top">
                      <td className="px-3 py-3 font-bold text-navy">{chapter.chapter_number}</td>
                      <td className="px-3 py-3 font-semibold text-ink">
                        <Link
                          to={`/sors/${category.slug}/chapters/${chapter.id}`}
                          className="text-brand hover:underline"
                        >
                          {chapter.title}
                        </Link>
                      </td>
                      <td className="px-3 py-3">{chapter.sort_order}</td>
                      <td className="px-3 py-3">{chapter.added_by_name || '—'}</td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/sors/${category.slug}/chapters/${chapter.id}`}
                            className="text-sm font-semibold text-brand hover:underline"
                          >
                            Items
                          </Link>
                          {canEdit ? (
                          <button
                            type="button"
                            aria-label={`Edit ${chapter.title}`}
                            className="grid h-8 w-8 place-items-center rounded-lg text-brand hover:bg-blue-50"
                            onClick={() => void startEdit(chapter)}
                          >
                            <Pencil size={16} />
                          </button>
                          ) : null}
                          {canDelete ? (
                          <button
                            type="button"
                            aria-label={`Delete ${chapter.title}`}
                            className="grid h-8 w-8 place-items-center rounded-lg text-rose-600 hover:bg-rose-50"
                            disabled={remove.isPending}
                            onClick={() => {
                              const confirmed = window.confirm(
                                `Delete chapter ${chapter.chapter_number} "${chapter.title}"? Linked chapter items are removed with it.`,
                              );
                              if (confirmed) remove.mutate(chapter.id);
                            }}
                          >
                            <Trash2 size={16} />
                          </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-6 text-sm text-muted">
              {search.trim() ? 'No chapters match that search.' : 'No chapters in this SOR yet.'}
            </p>
          )}
        </QueryState>
      </div>
    </div>
  );
}
