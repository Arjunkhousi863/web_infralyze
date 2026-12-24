import { useMutation, useQueryClient, type UseQueryResult } from '@tanstack/react-query';
import { GripVertical } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { QueryState } from '@/components/ui/query-state';
import { usePageTitle } from '@/hooks/use-page-title';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/lib/errors';
import { writeSuccessMessage } from '@/lib/writes';

export type LookupRecord = {
  id: string;
  name: string;
  sort_order: number;
  created_at: string;
  is_standard?: boolean;
};

export type LookupInput = {
  name: string;
  sort_order: number;
  is_standard?: boolean;
};

function sortedCopy(items: LookupRecord[]): LookupRecord[] {
  return [...items].sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
}

function withSequentialOrder(items: LookupRecord[]): LookupRecord[] {
  return items.map((item, index) => ({ ...item, sort_order: index + 1 }));
}

function payloadFor(
  item: Pick<LookupRecord, 'name' | 'sort_order' | 'is_standard'>,
  includeStandard: boolean,
): LookupInput {
  return includeStandard
    ? { name: item.name, sort_order: item.sort_order, is_standard: item.is_standard ?? true }
    : { name: item.name, sort_order: item.sort_order };
}

export function CircularLookupAdmin({
  title,
  noun,
  plural,
  recordLabel,
  queryKey,
  query,
  saveItem,
  deleteItem,
  description,
  deleteHint,
  showStandard = false,
}: {
  title: string;
  noun: string;
  plural?: string;
  recordLabel: string;
  queryKey: readonly unknown[];
  query: UseQueryResult<LookupRecord[]>;
  saveItem: (id: string | null, input: LookupInput) => Promise<unknown>;
  deleteItem: (id: string) => Promise<unknown>;
  description?: string;
  deleteHint?: string;
  showStandard?: boolean;
}) {
  usePageTitle(title);
  const toast = useToast();
  const client = useQueryClient();
  const [items, setItems] = useState<LookupRecord[]>([]);
  const [draft, setDraft] = useState('');
  const [draftStandard, setDraftStandard] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editStandard, setEditStandard] = useState(true);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const editInputRef = useRef<HTMLInputElement>(null);
  const addInputRef = useRef<HTMLInputElement>(null);
  const dragAllowed = useRef(false);
  const pluralNoun = plural ?? `${noun}s`;

  useEffect(() => {
    if (query.data) setItems(sortedCopy(query.data));
  }, [query.data]);

  useEffect(() => {
    if (editingId) editInputRef.current?.focus();
  }, [editingId]);

  async function invalidate() {
    await client.invalidateQueries({ queryKey });
  }

  const create = useMutation({
    mutationFn: ({ name, is_standard }: { name: string; is_standard: boolean }) =>
      saveItem(
        null,
        payloadFor(
          {
            name,
            sort_order: items.length ? Math.max(...items.map((item) => item.sort_order)) + 1 : 1,
            is_standard,
          },
          showStandard,
        ),
      ),
    onSuccess: async () => {
      setDraft('');
      setDraftStandard(true);
      await invalidate();
      toast(writeSuccessMessage(undefined, `${recordLabel} added`));
      addInputRef.current?.focus();
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  const rename = useMutation({
    mutationFn: ({
      id,
      name,
      sort_order,
      is_standard,
    }: {
      id: string;
      name: string;
      sort_order: number;
      is_standard: boolean;
    }) => saveItem(id, payloadFor({ name, sort_order, is_standard }, showStandard)),
    onSuccess: async () => {
      setEditingId(null);
      setEditName('');
      setEditStandard(true);
      await invalidate();
      toast(writeSuccessMessage(undefined, `${recordLabel} updated`));
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  const remove = useMutation({
    mutationFn: (id: string) => deleteItem(id),
    onSuccess: async () => {
      await invalidate();
      toast(`${recordLabel} removed`);
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  async function persistOrder(next: LookupRecord[]) {
    const ordered = withSequentialOrder(next);
    const previous = items;
    setItems(ordered);
    setBusy(true);
    try {
      const updates = ordered.filter((item) => {
        const before = previous.find((row) => row.id === item.id);
        return !before || before.sort_order !== item.sort_order;
      });
      await Promise.all(updates.map((item) => saveItem(item.id, payloadFor(item, showStandard))));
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

  function startEdit(item: LookupRecord) {
    setEditingId(item.id);
    setEditName(item.name);
    setEditStandard(item.is_standard ?? true);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditName('');
    setEditStandard(true);
  }

  function submitEdit(item: LookupRecord) {
    const name = editName.trim();
    if (!name) {
      toast('Name is required', 'error');
      return;
    }
    const standardUnchanged = !showStandard || editStandard === (item.is_standard ?? true);
    if (name === item.name && standardUnchanged) {
      cancelEdit();
      return;
    }
    rename.mutate({
      id: item.id,
      name,
      sort_order: item.sort_order,
      is_standard: editStandard,
    });
  }

  function submitCreate() {
    const name = draft.trim();
    if (!name) {
      toast('Name is required', 'error');
      return;
    }
    create.mutate({ name, is_standard: draftStandard });
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="rounded-3xl border border-line bg-white p-5 sm:p-6">
        <h1 className="text-xl font-extrabold text-navy">{title}</h1>
        <p className="mt-1 text-sm text-muted">
          {description ??
            `# is the order shown in the ${noun} dropdown — drag a row by its handle to reorder.`}
        </p>

        <form
          className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-line bg-white px-3"
          onSubmit={(event) => {
            event.preventDefault();
            submitCreate();
          }}
        >
          <input
            ref={addInputRef}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Add new..."
            className="h-11 min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-slate-400"
            disabled={create.isPending || busy}
          />
          {showStandard ? (
            <select
              aria-label="Material type"
              className="h-9 shrink-0 rounded-lg border border-line bg-white px-2 text-sm text-ink outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
              value={draftStandard ? 'standard' : 'non-standard'}
              onChange={(event) => setDraftStandard(event.target.value === 'standard')}
              disabled={create.isPending || busy}
            >
              <option value="standard">Standard</option>
              <option value="non-standard">Non-standard</option>
            </select>
          ) : null}
          <button
            type="submit"
            disabled={create.isPending || busy || !draft.trim()}
            className="shrink-0 text-sm font-semibold text-brand hover:text-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
          >
            {create.isPending ? 'Adding…' : 'Add'}
          </button>
        </form>

        <QueryState
          isLoading={query.isLoading}
          isError={query.isError}
          error={query.error}
          onRetry={() => void query.refetch()}
        >
          {items.length ? (
            <ul className="mt-2 divide-y divide-line">
              {items.map((item, index) => {
                const isEditing = editingId === item.id;
                const isDragging = dragId === item.id;
                const isOver = overId === item.id && dragId !== item.id;

                return (
                  <li
                    key={item.id}
                    draggable={!isEditing && !busy}
                    onDragStart={(event) => {
                      if (isEditing || !dragAllowed.current) {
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
                      'flex items-center gap-2 py-3 transition',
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

                    <span className="w-8 shrink-0 text-sm tabular-nums text-muted">
                      {index + 1}.
                    </span>

                    {isEditing ? (
                      <form
                        className="flex min-w-0 flex-1 flex-wrap items-center gap-2"
                        onSubmit={(event) => {
                          event.preventDefault();
                          submitEdit(item);
                        }}
                      >
                        <input
                          ref={editInputRef}
                          value={editName}
                          onChange={(event) => setEditName(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === 'Escape') cancelEdit();
                          }}
                          className="h-9 min-w-0 flex-1 rounded-lg border border-line px-2 text-sm text-ink outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
                          disabled={rename.isPending}
                        />
                        {showStandard ? (
                          <select
                            aria-label="Material type"
                            className="h-9 shrink-0 rounded-lg border border-line bg-white px-2 text-sm text-ink outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
                            value={editStandard ? 'standard' : 'non-standard'}
                            onChange={(event) => setEditStandard(event.target.value === 'standard')}
                            disabled={rename.isPending}
                          >
                            <option value="standard">Standard</option>
                            <option value="non-standard">Non-standard</option>
                          </select>
                        ) : null}
                        <button
                          type="submit"
                          className="shrink-0 text-sm font-semibold text-brand hover:text-brand-dark disabled:opacity-50"
                          disabled={rename.isPending || !editName.trim()}
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          className="shrink-0 text-sm font-semibold text-muted hover:text-ink"
                          onClick={cancelEdit}
                          disabled={rename.isPending}
                        >
                          Cancel
                        </button>
                      </form>
                    ) : (
                      <>
                        <div className="flex min-w-0 flex-1 items-center gap-2">
                          <p className="min-w-0 truncate text-sm font-medium text-ink">
                            {item.name}
                          </p>
                          {showStandard ? (
                            <span className="shrink-0 whitespace-nowrap">
                              <Badge tone={item.is_standard === false ? 'warning' : 'brand'}>
                                {item.is_standard === false ? 'Non-standard' : 'Standard'}
                              </Badge>
                            </span>
                          ) : null}
                        </div>
                        <div className="flex shrink-0 items-center gap-3">
                          <button
                            type="button"
                            className="text-sm font-semibold text-brand hover:text-brand-dark"
                            onClick={() => startEdit(item)}
                            disabled={busy || remove.isPending}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="text-sm font-semibold text-rose-600 hover:text-rose-700 disabled:opacity-50"
                            disabled={busy || remove.isPending}
                            onClick={() => {
                              const confirmed = window.confirm(
                                deleteHint
                                  ? `Delete "${item.name}"? ${deleteHint}`
                                  : `Delete "${item.name}"? This fails if circulars still use this ${noun}.`,
                              );
                              if (confirmed) remove.mutate(item.id);
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-8 text-center text-sm text-muted">
              No {pluralNoun} yet. Add the first one above.
            </p>
          )}
        </QueryState>
      </div>
    </div>
  );
}
