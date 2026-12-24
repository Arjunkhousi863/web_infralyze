import { useMutation, useQueryClient } from '@tanstack/react-query';
import { GripVertical, ImageIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { QueryState } from '@/components/ui/query-state';
import {
  PROJECT_CATEGORY_ICONS,
  projectCategoryIcon,
} from '@/config/project-category-icons';
import { queryKeys, useAdminProjectCategories } from '@/hooks/queries';
import { usePageTitle } from '@/hooks/use-page-title';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/lib/errors';
import { writeSuccessMessage } from '@/lib/writes';
import { projectCategoriesService } from '@/services/project-categories.service';
import type { ProjectCategory } from '@/types/content';

type FormState = {
  name: string;
  icon: string;
  coming_soon: boolean;
  image: File | null;
  clear_image: boolean;
};

const blankForm = (): FormState => ({
  name: '',
  icon: 'ruler',
  coming_soon: false,
  image: null,
  clear_image: false,
});

function sortedCopy(items: ProjectCategory[]): ProjectCategory[] {
  return [...items].sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
}

function withSequentialOrder(items: ProjectCategory[]): ProjectCategory[] {
  return items.map((item, index) => ({ ...item, sort_order: index + 1 }));
}

export function ProjectCategoriesAdminPage() {
  usePageTitle('SOR categories');
  const query = useAdminProjectCategories();
  const toast = useToast();
  const client = useQueryClient();
  const [items, setItems] = useState<ProjectCategory[]>([]);
  const [form, setForm] = useState<FormState>(blankForm());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const dragAllowed = useRef(false);

  useEffect(() => {
    if (query.data) setItems(sortedCopy(query.data));
  }, [query.data]);

  useEffect(() => {
    if (!form.image) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(form.image);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [form.image]);

  async function invalidate() {
    await client.invalidateQueries({ queryKey: queryKeys.adminProjectCategories });
    await client.invalidateQueries({ queryKey: queryKeys.projectCategories });
    await client.invalidateQueries({ queryKey: queryKeys.home });
  }

  function resetForm() {
    setForm(blankForm());
    setEditingId(null);
    if (fileRef.current) fileRef.current.value = '';
  }

  const save = useMutation({
    mutationFn: async () => {
      const name = form.name.trim();
      if (!name) throw new Error('Name is required');
      const payload = {
        name,
        icon: form.icon,
        coming_soon: form.coming_soon,
        image: form.image,
        clear_image: form.clear_image,
        sort_order: editingId
          ? items.find((item) => item.id === editingId)?.sort_order
          : items.length
            ? Math.max(...items.map((item) => item.sort_order)) + 1
            : 1,
      };
      if (editingId) return projectCategoriesService.update(editingId, payload);
      return projectCategoriesService.create(payload);
    },
    onSuccess: async (result) => {
      const wasEditing = Boolean(editingId);
      resetForm();
      await invalidate();
      toast(writeSuccessMessage(result, wasEditing ? 'SOR category updated' : 'SOR category added'));
      nameRef.current?.focus();
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  const remove = useMutation({
    mutationFn: (id: string) => projectCategoriesService.remove(id),
    onSuccess: async () => {
      if (editingId) resetForm();
      await invalidate();
      toast('SOR category removed');
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  async function persistOrder(next: ProjectCategory[]) {
    const ordered = withSequentialOrder(next);
    const previous = items;
    setItems(ordered);
    setBusy(true);
    try {
      const updates = ordered.filter((item) => {
        const before = previous.find((row) => row.id === item.id);
        return !before || before.sort_order !== item.sort_order;
      });
      await Promise.all(
        updates.map((item) =>
          projectCategoriesService.update(item.id, { sort_order: item.sort_order }),
        ),
      );
      await invalidate();
    } catch (error) {
      setItems(previous);
      toast(getErrorMessage(error), 'error');
    } finally {
      setBusy(false);
    }
  }

  function moveItem(fromId: string, toId: string) {
    if (fromId === toId) return;
    const fromIndex = items.findIndex((item) => item.id === fromId);
    const toIndex = items.findIndex((item) => item.id === toId);
    if (fromIndex < 0 || toIndex < 0) return;
    const next = [...items];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    void persistOrder(next);
  }

  function startEdit(item: ProjectCategory) {
    setEditingId(item.id);
    setForm({
      name: item.name,
      icon: item.icon || 'ruler',
      coming_soon: item.coming_soon,
      image: null,
      clear_image: false,
    });
    if (fileRef.current) fileRef.current.value = '';
    nameRef.current?.focus();
  }

  const SelectedIcon = projectCategoryIcon(form.icon).Icon;
  const editingItem = editingId ? items.find((item) => item.id === editingId) : null;
  const formImagePreview =
    previewUrl ||
    (!form.clear_image && editingItem?.image_url ? editingItem.image_url : null);

  return (
    <div className="mx-auto max-w-4xl">
      <div className="rounded-3xl border border-line bg-white p-5 sm:p-6">
        <h1 className="text-xl font-extrabold text-navy">SOR categories</h1>
        <p className="mt-1 max-w-3xl text-sm leading-6 text-muted">
          # is the order shown as cards on the home page — drag a row by its handle to reorder.
          Upload an image for the card background, pick an icon, and mark &apos;coming soon&apos; to
          show it disabled with nothing happening on click.
        </p>

        <QueryState
          isLoading={query.isLoading}
          isError={query.isError}
          error={query.error}
          onRetry={() => void query.refetch()}
        >
          {items.length ? (
            <ul className="mt-5 divide-y divide-line">
              {items.map((item, index) => {
                const { Icon } = projectCategoryIcon(item.icon);
                const isDragging = dragId === item.id;
                const isOver = overId === item.id && dragId !== item.id;

                return (
                  <li
                    key={item.id}
                    draggable={!busy}
                    onDragStart={(event) => {
                      if (!dragAllowed.current) {
                        event.preventDefault();
                        return;
                      }
                      setDragId(item.id);
                      event.dataTransfer.effectAllowed = 'move';
                      event.dataTransfer.setData('text/plain', item.id);
                    }}
                    onDragOver={(event) => {
                      event.preventDefault();
                      event.dataTransfer.dropEffect = 'move';
                      if (overId !== item.id) setOverId(item.id);
                    }}
                    onDragLeave={() => {
                      if (overId === item.id) setOverId(null);
                    }}
                    onDrop={(event) => {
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
                      'flex items-center gap-3 py-3 transition',
                      isDragging && 'opacity-40',
                      isOver && 'bg-brand/5',
                    )}
                  >
                    <span
                      role="button"
                      tabIndex={0}
                      aria-label={`Drag to reorder ${item.name}`}
                      className="shrink-0 cursor-grab touch-none text-slate-300 hover:text-slate-500 active:cursor-grabbing"
                      onMouseDown={() => {
                        dragAllowed.current = true;
                      }}
                      onTouchStart={() => {
                        dragAllowed.current = true;
                      }}
                    >
                      <GripVertical size={18} />
                    </span>

                    <span className="w-7 shrink-0 text-sm tabular-nums text-muted">
                      {index + 1}.
                    </span>

                    <div className="h-12 w-16 shrink-0 overflow-hidden rounded-lg border border-line bg-surface">
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="grid h-full place-items-center text-slate-300">
                          <ImageIcon size={18} />
                        </div>
                      )}
                    </div>

                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <Icon size={18} className="shrink-0 text-muted" />
                      <Link
                        to={`/admin/chapters/${item.id}`}
                        className="truncate text-sm font-bold text-ink hover:text-brand"
                        onClick={(event) => event.stopPropagation()}
                      >
                        {item.name}
                      </Link>
                      {item.coming_soon ? <Badge tone="warning">Coming soon</Badge> : null}
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      <Link
                        to={`/admin/chapters/${item.id}`}
                        className="text-sm font-semibold text-brand hover:text-brand-dark"
                      >
                        Chapters
                      </Link>
                      <button
                        type="button"
                        className="text-sm font-semibold text-brand hover:text-brand-dark"
                        onClick={() => startEdit(item)}
                        disabled={busy || save.isPending}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="text-sm font-semibold text-rose-600 hover:text-rose-700 disabled:opacity-50"
                        disabled={busy || remove.isPending}
                        onClick={() => {
                          const confirmed = window.confirm(
                            `Delete "${item.name}"? Its image will be removed from storage too.`,
                          );
                          if (confirmed) remove.mutate(item.id);
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-8 text-center text-sm text-muted">
              No SOR categories yet. Add the first one below.
            </p>
          )}
        </QueryState>

        <form
          className="mt-6 space-y-4 border-t border-line pt-5"
          onSubmit={(event) => {
            event.preventDefault();
            save.mutate();
          }}
        >
          <div className="grid gap-3 lg:grid-cols-[1fr_auto_auto] lg:items-center">
            <input
              ref={nameRef}
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              placeholder="Category name"
              className="h-11 w-full rounded-xl border border-line bg-white px-3 text-sm text-ink outline-none placeholder:text-slate-400 focus:border-brand focus:ring-4 focus:ring-brand/15"
              required
              disabled={save.isPending}
            />

            <label className="flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-line bg-white px-3 text-sm text-muted">
              <span className="rounded-md border border-line bg-surface px-2 py-1 text-xs font-semibold text-ink">
                Choose File
              </span>
              <span className="max-w-36 truncate">
                {form.image?.name ||
                  (form.clear_image
                    ? 'Image will be cleared'
                    : editingItem?.image_url
                      ? 'Keep current image'
                      : 'No file chosen')}
              </span>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="sr-only"
                disabled={save.isPending}
                onChange={(event) => {
                  const file = event.target.files?.[0] ?? null;
                  setForm({ ...form, image: file, clear_image: false });
                }}
              />
            </label>

            <label className="relative flex h-11 items-center gap-2 rounded-xl border border-line bg-white px-3 text-sm text-ink">
              <SelectedIcon size={16} className="shrink-0 text-muted" />
              <select
                value={form.icon}
                onChange={(event) => setForm({ ...form, icon: event.target.value })}
                className="h-full w-full min-w-28 appearance-none bg-transparent pr-4 outline-none"
                disabled={save.isPending}
              >
                {PROJECT_CATEGORY_ICONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {(formImagePreview || editingItem?.image_url) && (
            <div className="flex flex-wrap items-center gap-3">
              {formImagePreview ? (
                <img
                  src={formImagePreview}
                  alt=""
                  className="h-16 w-24 rounded-lg border border-line object-cover"
                />
              ) : null}
              {editingItem?.image_url && !form.clear_image ? (
                <button
                  type="button"
                  className="text-sm font-semibold text-rose-600 hover:text-rose-700"
                  onClick={() => {
                    setForm({ ...form, image: null, clear_image: true });
                    if (fileRef.current) fileRef.current.value = '';
                  }}
                  disabled={save.isPending}
                >
                  Remove image
                </button>
              ) : null}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                className="h-4 w-4 accent-brand"
                checked={form.coming_soon}
                onChange={(event) => setForm({ ...form, coming_soon: event.target.checked })}
                disabled={save.isPending}
              />
              Coming soon (shown disabled, not clickable)
            </label>

            <div className="flex items-center gap-4">
              <button
                type="submit"
                disabled={save.isPending || busy || !form.name.trim()}
                className="rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
              >
                {save.isPending ? 'Saving…' : editingId ? 'Save' : 'Add'}
              </button>
              <button
                type="button"
                className="text-sm font-semibold text-muted hover:text-ink"
                onClick={resetForm}
                disabled={save.isPending}
              >
                Cancel
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
