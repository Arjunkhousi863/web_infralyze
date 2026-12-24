import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/field';
import { EmptyState, QueryState } from '@/components/ui/query-state';
import { queryKeys, useAdminImportantLinks } from '@/hooks/queries';
import { usePageTitle } from '@/hooks/use-page-title';
import { useToast } from '@/hooks/use-toast';
import { getErrorMessage } from '@/lib/errors';
import { writeSuccessMessage } from '@/lib/writes';
import { importantLinksService } from '@/services/important-links.service';
import type { ImportantLink, ImportantLinkInput } from '@/types/content';

const blank = (): ImportantLinkInput => ({ name: '', url: 'https://', sort_order: 0 });

function isValidHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test(value.trim());
}

export function ImportantLinksAdminPage() {
  usePageTitle('Important links');
  const query = useAdminImportantLinks();
  const toast = useToast();
  const client = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ImportantLinkInput>(blank());

  const save = useMutation({
    mutationFn: () =>
      editingId
        ? importantLinksService.update(editingId, form)
        : importantLinksService.create(form),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: queryKeys.adminImportantLinks });
      await client.invalidateQueries({ queryKey: queryKeys.importantLinks });
      setForm(blank());
      setEditingId(null);
      toast(writeSuccessMessage(undefined, 'Link saved'));
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  const remove = useMutation({
    mutationFn: (id: string) => importantLinksService.remove(id),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: queryKeys.adminImportantLinks });
      await client.invalidateQueries({ queryKey: queryKeys.importantLinks });
      toast('Link removed');
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  function edit(item: ImportantLink) {
    setEditingId(item.id);
    setForm({ name: item.name, url: item.url, sort_order: item.sort_order });
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
      <form
        className="h-fit space-y-3 rounded-3xl border border-line bg-white p-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (!isValidHttpUrl(form.url)) {
            toast('URL must start with http:// or https://', 'error');
            return;
          }
          save.mutate();
        }}
      >
        <h1 className="text-xl font-extrabold text-navy">
          {editingId ? 'Edit important link' : 'New important link'}
        </h1>
        <Field label="Name" htmlFor="il-name">
          <Input
            id="il-name"
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
            required
          />
        </Field>
        <Field label="URL" htmlFor="il-url">
          <Input
            id="il-url"
            type="url"
            value={form.url}
            onChange={(event) => setForm({ ...form, url: event.target.value })}
            placeholder="https://example.com"
            required
          />
        </Field>
        <Field label="Sort order" htmlFor="il-sort">
          <Input
            id="il-sort"
            type="number"
            value={form.sort_order}
            onChange={(event) =>
              setForm({ ...form, sort_order: Number(event.target.value) || 0 })
            }
          />
        </Field>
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
        {query.data?.length ? (
          <ul className="space-y-3">
            {query.data.map((item) => (
              <li key={item.id} className="rounded-3xl border border-line bg-white p-5">
                <h2 className="font-extrabold text-navy">{item.name}</h2>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 block break-all text-sm text-brand hover:underline"
                >
                  {item.url}
                </a>
                <p className="mt-2 text-xs font-bold uppercase text-muted">
                  Sort order {item.sort_order}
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
        ) : (
          <EmptyState
            title="No important links yet"
            body="Add a link on the left. It will appear on the home page in sort order."
          />
        )}
      </QueryState>
    </div>
  );
}
