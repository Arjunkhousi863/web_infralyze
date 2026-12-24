import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Eye, GripVertical, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { LabCard } from '@/components/labs/lab-card';
import { LabFilters } from '@/components/labs/lab-filters';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea } from '@/components/ui/field';
import { EmptyState, QueryState } from '@/components/ui/query-state';
import { queryKeys, useAdminLabs } from '@/hooks/queries';
import { usePageTitle } from '@/hooks/use-page-title';
import { usePermissions } from '@/hooks/use-permissions';
import { useToast } from '@/hooks/use-toast';
import { PERM } from '@/lib/permissions';
import { writeSuccessMessage } from '@/lib/writes';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/lib/errors';
import { labTypeLabel, wordCount } from '@/lib/lab';
import { labsService } from '@/services/labs.service';
import type { Lab, LabType, LabWrite } from '@/types/content';

type FormState = {
  name: string;
  lab_type: LabType;
  contact_person: string;
  contact_mobile: string;
  address: string;
  email: string;
  website: string;
  description: string;
  map_url: string;
  logo: File | null;
  clear_logo: boolean;
};

const blank = (): FormState => ({
  name: '',
  lab_type: 'government',
  contact_person: '',
  contact_mobile: '',
  address: '',
  email: '',
  website: '',
  description: '',
  map_url: '',
  logo: null,
  clear_logo: false,
});

export function LabsAdminPage() {
  usePageTitle('Labs');
  const [search, setSearch] = useState('');
  const [labType, setLabType] = useState<'all' | LabType>('all');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Lab | null>(null);
  const [viewing, setViewing] = useState<Lab | null>(null);
  const [form, setForm] = useState<FormState>(blank());
  const [items, setItems] = useState<Lab[]>([]);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const dragAllowed = useRef(false);
  const query = useAdminLabs({
    search: search.trim() || undefined,
    lab_type: labType,
  });
  const toast = useToast();
  const { can } = usePermissions();
  const canCreate = can(PERM.labsCreate);
  const canEdit = can(PERM.labsEdit);
  const canDelete = can(PERM.labsDelete);
  const client = useQueryClient();
  const words = wordCount(form.description);
  const searchActive = Boolean(search.trim());
  const typeFilterActive = labType !== 'all';
  const paginationActive = false;
  const reorderLocked = searchActive || typeFilterActive || paginationActive;
  const canReorder = canEdit && !reorderLocked && !reordering;

  async function refresh() {
    await client.invalidateQueries({ queryKey: ['admin', 'labs'] });
    await client.invalidateQueries({ queryKey: ['labs'] });
    await client.invalidateQueries({ queryKey: queryKeys.lab(editing?.id ?? '') });
  }

  useEffect(() => {
    if (reordering) return;
    if (query.data) setItems(query.data);
  }, [query.data, reordering]);

  async function persistOrder(next: Lab[]) {
    const previous = items;
    setItems(next);
    setReordering(true);
    try {
      const saved = await labsService.reorder(next.map((lab) => lab.id));
      const ordered = saved.length ? saved : next;
      setItems(ordered);
      client.setQueryData(queryKeys.adminLabs('all', ''), ordered);
      await client.invalidateQueries({ queryKey: ['labs'] });
    } catch (error) {
      setItems(previous);
      toast(getErrorMessage(error), 'error');
    } finally {
      setReordering(false);
    }
  }

  function moveItem(fromId: string, toId: string) {
    if (!canReorder || fromId === toId) return;
    const fromIndex = items.findIndex((item) => item.id === fromId);
    const toIndex = items.findIndex((item) => item.id === toId);
    if (fromIndex < 0 || toIndex < 0) return;
    const next = [...items];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    void persistOrder(next);
  }

  function closeModal() {
    setOpen(false);
    setEditing(null);
    setForm(blank());
    if (fileRef.current) fileRef.current.value = '';
  }

  function startCreate() {
    setEditing(null);
    setForm(blank());
    if (fileRef.current) fileRef.current.value = '';
    setOpen(true);
  }

  function startEdit(lab: Lab) {
    setViewing(null);
    setEditing(lab);
    setForm({
      name: lab.name,
      lab_type: lab.lab_type === 'private' ? 'private' : 'government',
      contact_person: lab.contact_person ?? '',
      contact_mobile: lab.contact_mobile ?? '',
      address: lab.address ?? '',
      email: lab.email ?? '',
      website: lab.website ?? '',
      description: lab.description ?? '',
      map_url: lab.map_url ?? '',
      logo: null,
      clear_logo: false,
    });
    if (fileRef.current) fileRef.current.value = '';
    setOpen(true);
  }

  const save = useMutation({
    mutationFn: async () => {
      if (!form.name.trim()) throw new Error('Name of lab is required');
      if (words > 50) throw new Error('Description can be at most 50 words');
      const payload: LabWrite = {
        name: form.name.trim(),
        lab_type: form.lab_type,
        contact_person: form.contact_person.trim() || '',
        contact_mobile: form.contact_mobile.trim() || '',
        address: form.address.trim() || '',
        email: form.email.trim() || '',
        website: form.website.trim() || '',
        description: form.description.trim() || '',
        map_url: form.map_url.trim() || '',
        logo: form.logo,
        clear_logo: form.clear_logo,
      };
      if (editing) return labsService.update(editing.id, payload);
      return labsService.create(payload);
    },
    onSuccess: async (result) => {
      closeModal();
      await refresh();
      toast(writeSuccessMessage(result, editing ? 'Lab updated' : 'Lab added'));
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  const remove = useMutation({
    mutationFn: (id: string) => labsService.remove(id),
    onSuccess: async () => {
      await refresh();
      toast('Lab removed');
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  function confirmDelete(lab: Lab) {
    const confirmed = window.confirm(
      `Delete "${lab.name}"? Its logo will be removed from storage too.`,
    );
    if (confirmed) {
      setViewing(null);
      remove.mutate(lab.id);
    }
  }

  useEffect(() => {
    if (!open && !viewing) return;
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      if (open) {
        closeModal();
        return;
      }
      setViewing(null);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, viewing]);

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy">Labs</h1>
          <p className="mt-1 text-sm text-muted">
            Manage the public labs directory. Search and filter by government or private.
          </p>
        </div>
        {canCreate ? <Button onClick={startCreate}>Add lab</Button> : null}
      </div>

      <div className="mt-5">
        <LabFilters
          search={search}
          labType={labType}
          onSearchChange={setSearch}
          onLabTypeChange={setLabType}
        />
      </div>

      {reorderLocked ? (
        <p className="mt-4 text-sm text-muted">Clear search and filters to reorder labs.</p>
      ) : null}

      <div className="mt-6">
        <QueryState
          isLoading={query.isLoading}
          isError={query.isError}
          error={query.error}
          onRetry={() => void query.refetch()}
        >
          {items.length ? (
            <ul className="space-y-3">
              {items.map((lab) => {
                const isDragging = dragId === lab.id;
                const isOver = overId === lab.id && dragId !== lab.id;
                return (
                  <li
                    key={lab.id}
                    draggable={canReorder}
                    className={cn(
                      'flex cursor-pointer flex-wrap items-center gap-3 rounded-2xl border border-line bg-white p-3 transition hover:border-brand/40 hover:bg-slate-50/70 sm:p-4',
                      isDragging && 'opacity-40',
                      isOver && 'border-brand/40 bg-brand/5',
                    )}
                    onClick={() => setViewing(lab)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        setViewing(lab);
                      }
                    }}
                    onDragStart={(event) => {
                      if (!canReorder || !dragAllowed.current) {
                        event.preventDefault();
                        return;
                      }
                      setDragId(lab.id);
                      event.dataTransfer.effectAllowed = 'move';
                      event.dataTransfer.setData('text/plain', lab.id);
                    }}
                    onDragOver={(event) => {
                      if (!canReorder) return;
                      event.preventDefault();
                      event.dataTransfer.dropEffect = 'move';
                      if (overId !== lab.id) setOverId(lab.id);
                    }}
                    onDragLeave={() => {
                      if (overId === lab.id) setOverId(null);
                    }}
                    onDrop={(event) => {
                      if (!canReorder) return;
                      event.preventDefault();
                      const fromId = event.dataTransfer.getData('text/plain') || dragId;
                      dragAllowed.current = false;
                      setOverId(null);
                      setDragId(null);
                      if (fromId) moveItem(fromId, lab.id);
                    }}
                    onDragEnd={() => {
                      dragAllowed.current = false;
                      setDragId(null);
                      setOverId(null);
                    }}
                    role="button"
                    tabIndex={0}
                  >
                    <span
                      role="button"
                      tabIndex={canReorder ? 0 : -1}
                      aria-label={`Drag to reorder ${lab.name}`}
                      aria-disabled={!canReorder}
                      className={cn(
                        'shrink-0 touch-none text-slate-300',
                        canReorder
                          ? 'cursor-grab hover:text-slate-500 active:cursor-grabbing'
                          : 'cursor-not-allowed opacity-40',
                      )}
                      onClick={(event) => event.stopPropagation()}
                      onKeyDown={(event) => event.stopPropagation()}
                      onMouseDown={() => {
                        if (canReorder) dragAllowed.current = true;
                      }}
                      onTouchStart={() => {
                        if (canReorder) dragAllowed.current = true;
                      }}
                    >
                      <GripVertical size={18} />
                    </span>
                    <div className="h-14 w-20 shrink-0 overflow-hidden rounded-xl border border-line bg-surface">
                      {lab.logo_url ? (
                        <img src={lab.logo_url} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <div className="grid h-full place-items-center text-[10px] font-semibold text-muted">
                          No logo
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate text-sm font-extrabold text-navy">{lab.name}</h2>
                        <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                          {labTypeLabel(lab.lab_type)}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-xs text-muted">
                        {[lab.contact_person, lab.contact_mobile, lab.email]
                          .filter(Boolean)
                          .join(' · ') || 'No contact details yet'}
                      </p>
                      {lab.address ? (
                        <p className="mt-0.5 truncate text-xs text-muted">{lab.address}</p>
                      ) : null}
                    </div>
                    <div
                      className="flex shrink-0 gap-2"
                      onClick={(event) => event.stopPropagation()}
                      onKeyDown={(event) => event.stopPropagation()}
                    >
                      <Button size="sm" variant="secondary" onClick={() => setViewing(lab)}>
                        <Eye size={15} />
                        View
                      </Button>
                      {canEdit ? (
                      <Button size="sm" variant="secondary" onClick={() => startEdit(lab)}>
                        Edit
                      </Button>
                      ) : null}
                      {canDelete ? (
                      <Button size="sm" variant="dangerOutline" onClick={() => confirmDelete(lab)}>
                        <Trash2 size={15} />
                        Delete
                      </Button>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState title="No labs yet" body="Add a lab to show it in the public directory." />
          )}
        </QueryState>
      </div>

      {viewing ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-navy/40 p-4"
          onClick={() => setViewing(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="lab-view-title"
            className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close"
              className="absolute right-3 top-3 z-10 rounded-full bg-white/90 p-2 text-muted shadow hover:bg-white"
              onClick={() => setViewing(null)}
            >
              <X size={18} />
            </button>
            <h2 id="lab-view-title" className="sr-only">
              {viewing.name}
            </h2>
            <LabCard
              lab={viewing}
              linkTitle={false}
              onEdit={() => startEdit(viewing)}
              onDelete={() => confirmDelete(viewing)}
            />
          </div>
        </div>
      ) : null}

      {open ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-navy/40 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="lab-modal-title"
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-line bg-white p-5 shadow-xl sm:p-6"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 id="lab-modal-title" className="text-xl font-extrabold text-navy">
                {editing ? 'Edit lab' : 'Add lab'}
              </h2>
              <button
                type="button"
                aria-label="Close"
                className="rounded-full p-2 text-muted hover:bg-slate-100"
                onClick={closeModal}
              >
                <X size={18} />
              </button>
            </div>

            <form
              className="mt-5 space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                save.mutate();
              }}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Name of lab *" htmlFor="lab-name">
                  <Input
                    id="lab-name"
                    value={form.name}
                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                    required
                  />
                </Field>
                <Field label="Type of lab *" htmlFor="lab-type">
                  <Select
                    id="lab-type"
                    value={form.lab_type}
                    onChange={(event) =>
                      setForm({ ...form, lab_type: event.target.value as LabType })
                    }
                    required
                  >
                    <option value="government">Government</option>
                    <option value="private">Private</option>
                  </Select>
                </Field>
                <Field label="Contact person" htmlFor="lab-contact">
                  <Input
                    id="lab-contact"
                    value={form.contact_person}
                    onChange={(event) => setForm({ ...form, contact_person: event.target.value })}
                  />
                </Field>
                <Field label="Mobile number of contact person" htmlFor="lab-mobile">
                  <Input
                    id="lab-mobile"
                    value={form.contact_mobile}
                    onChange={(event) => setForm({ ...form, contact_mobile: event.target.value })}
                  />
                </Field>
              </div>

              <Field label="Address" htmlFor="lab-address">
                <Textarea
                  id="lab-address"
                  value={form.address}
                  onChange={(event) => setForm({ ...form, address: event.target.value })}
                />
              </Field>

              <Field
                label="Google Maps location link"
                htmlFor="lab-map"
                hint="In Google Maps, open the lab's location → Share → Copy link."
              >
                <Input
                  id="lab-map"
                  value={form.map_url}
                  onChange={(event) => setForm({ ...form, map_url: event.target.value })}
                  placeholder="https://maps.app.goo.gl/..."
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Email" htmlFor="lab-email">
                  <Input
                    id="lab-email"
                    type="email"
                    value={form.email}
                    onChange={(event) => setForm({ ...form, email: event.target.value })}
                  />
                </Field>
                <Field label="Website" htmlFor="lab-website">
                  <Input
                    id="lab-website"
                    value={form.website}
                    onChange={(event) => setForm({ ...form, website: event.target.value })}
                    placeholder="www.example.com"
                  />
                </Field>
              </div>

              <Field
                label="Description"
                htmlFor="lab-description"
                hint={`${words} / 50 words`}
                error={words > 50 ? 'Keep the description to 50 words or fewer.' : undefined}
              >
                <Textarea
                  id="lab-description"
                  value={form.description}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                />
              </Field>

              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2 text-sm font-semibold text-ink">
                  Choose image
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(event) => {
                      const file = event.target.files?.[0] ?? null;
                      setForm({ ...form, logo: file, clear_logo: false });
                    }}
                  />
                </label>
                <span className="text-sm text-muted">
                  {form.logo?.name ||
                    (form.clear_logo
                      ? 'Logo will be cleared'
                      : editing?.logo_url
                        ? 'Keep current logo'
                        : 'Logo or photo of the lab')}
                </span>
                {editing?.logo_url && !form.clear_logo ? (
                  <button
                    type="button"
                    className="text-sm font-semibold text-rose-600"
                    onClick={() => {
                      setForm({ ...form, logo: null, clear_logo: true });
                      if (fileRef.current) fileRef.current.value = '';
                    }}
                  >
                    Remove logo
                  </button>
                ) : null}
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button type="button" variant="secondary" onClick={closeModal}>
                  Cancel
                </Button>
                <Button type="submit" loading={save.isPending} disabled={words > 50}>
                  {editing ? 'Save lab' : 'Add lab'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
