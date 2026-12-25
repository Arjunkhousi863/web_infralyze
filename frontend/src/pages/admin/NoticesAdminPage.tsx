import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, Input, Textarea } from '@/components/ui/field';
import { useToast } from '@/hooks/use-toast';
import { QueryState } from '@/components/ui/query-state';
import { useAdminNotices } from '@/hooks/queries';
import { usePageTitle } from '@/hooks/use-page-title';
import { getErrorMessage } from '@/lib/errors';
import { adminService } from '@/services/admin.service';
import type { Notice, NoticeInput } from '@/types/content';

const blank = (): NoticeInput => ({ title: '', body: '', is_active: true });

export function NoticesAdminPage() {
  usePageTitle('Notices');
  const query = useAdminNotices();
  const toast = useToast();
  const client = useQueryClient();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<NoticeInput>(blank());

  const save = useMutation({
    mutationFn: () =>
      editingId ? adminService.updateNotice(editingId, form) : adminService.createNotice(form),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['admin', 'notices'] });
      await client.invalidateQueries({ queryKey: ['home'] });
      await client.invalidateQueries({ queryKey: ['admin', 'overview'] });
      setForm(blank());
      setEditingId(null);
      toast('Notice saved');
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  const remove = useMutation({
    mutationFn: (id: number) => adminService.deleteNotice(id),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['admin', 'notices'] });
      toast('Notice removed');
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  function edit(item: Notice) {
    setEditingId(item.id);
    setForm({ title: item.title, body: item.body, is_active: item.is_active });
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
      <form
        className="h-fit space-y-3 rounded-2xl border border-line bg-white p-5"
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate();
        }}
      >
        <h1 className="text-xl font-extrabold text-navy">
          {editingId ? 'Edit notice' : 'New notice'}
        </h1>
        <Field label="Title" htmlFor="n-title">
          <Input
            id="n-title"
            value={form.title}
            onChange={(event) => setForm({ ...form, title: event.target.value })}
            required
          />
        </Field>
        <Field label="Body" htmlFor="n-body">
          <Textarea
            id="n-body"
            value={form.body}
            onChange={(event) => setForm({ ...form, body: event.target.value })}
            required
          />
        </Field>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            checked={form.is_active}
            onChange={(event) => setForm({ ...form, is_active: event.target.checked })}
          />
          Show on the site
        </label>
        <div className="flex gap-2">
          <Button type="submit" loading={save.isPending}>
            Save
          </Button>
          {editingId ? (
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setEditingId(null);
                setForm(blank());
              }}
            >
              Cancel
            </Button>
          ) : null}
        </div>
      </form>
      <QueryState
        isLoading={query.isLoading}
        isError={query.isError}
        error={query.error}
        onRetry={() => void query.refetch()}
      >
        <ul className="space-y-3">
          {query.data?.map((item) => (
            <li key={item.id} className="rounded-2xl border border-line bg-white p-5">
              <h2 className="font-extrabold text-navy">{item.title}</h2>
              <p className="mt-1 text-sm text-muted">{item.body}</p>
              <p className="mt-2 text-xs font-bold uppercase text-brand">
                {item.is_active ? 'Visible' : 'Hidden'}
              </p>
              <div className="mt-3 flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => edit(item)}>
                  Edit
                </Button>
                <Button size="sm" variant="danger" onClick={() => remove.mutate(item.id)}>
                  Delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </QueryState>
    </div>
  );
}
