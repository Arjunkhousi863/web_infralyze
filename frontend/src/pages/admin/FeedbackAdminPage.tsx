import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { QueryState } from '@/components/ui/query-state';
import {
  feedbackStatuses,
  feedbackStatusLabel,
  feedbackTypeLabel,
  feedbackTypes,
} from '@/config/site';
import { useAdminFeedback } from '@/hooks/queries';
import { usePageTitle } from '@/hooks/use-page-title';
import { usePermissions } from '@/hooks/use-permissions';
import { useToast } from '@/hooks/use-toast';
import { PERM } from '@/lib/permissions';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/lib/errors';
import { formatDateTime } from '@/lib/format';
import { adminService } from '@/services/admin.service';
import type { FeedbackStatus } from '@/types/content';

const statusFilters = ['all', ...feedbackStatuses.map((status) => status.value)] as const;
const typeFilters = ['all', ...feedbackTypes.map((type) => type.value)] as const;

function statusTone(status: string): 'warning' | 'brand' | 'success' | 'neutral' {
  if (status === 'new') return 'warning';
  if (status === 'read') return 'brand';
  if (status === 'resolved') return 'success';
  return 'neutral';
}

export function FeedbackAdminPage() {
  usePageTitle('Feedback');
  const [status, setStatus] = useState<(typeof statusFilters)[number]>('all');
  const [type, setType] = useState<(typeof typeFilters)[number]>('all');
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const query = useAdminFeedback({
    status: status === 'all' ? 'all' : status,
    type: type === 'all' ? 'all' : type,
  });
  const toast = useToast();
  const { can } = usePermissions();
  const canManage = can(PERM.feedbackManage);
  const client = useQueryClient();

  async function refresh() {
    await client.invalidateQueries({ queryKey: ['admin', 'feedback'] });
    await client.invalidateQueries({ queryKey: ['admin', 'overview'] });
  }

  const update = useMutation({
    mutationFn: ({ id, next }: { id: string; next: FeedbackStatus }) =>
      adminService.updateFeedback(id, next),
    onSuccess: async () => {
      await refresh();
      toast('Status updated');
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  const remove = useMutation({
    mutationFn: (id: string) => adminService.deleteFeedback(id),
    onSuccess: async () => {
      setPendingDelete(null);
      await refresh();
      toast('Feedback deleted');
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  return (
    <div>
      <h1 className="text-2xl font-extrabold text-navy">Feedback & requests</h1>
      <p className="mt-1 text-sm text-muted">
        Messages from the public form. Mark them read or resolved, or remove one.
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        {statusFilters.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setStatus(item)}
            className={cn(
              'rounded-full px-3 py-1.5 text-sm font-bold',
              status === item ? 'bg-navy text-white' : 'bg-white ring-1 ring-line',
            )}
          >
            {item === 'all' ? 'All statuses' : feedbackStatusLabel(item)}
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {typeFilters.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setType(item)}
            className={cn(
              'rounded-full px-3 py-1.5 text-sm font-semibold',
              type === item ? 'bg-brand text-white' : 'bg-white text-ink ring-1 ring-line',
            )}
          >
            {item === 'all' ? 'All types' : feedbackTypeLabel(item)}
          </button>
        ))}
      </div>
      <div className="mt-4">
        <QueryState
          isLoading={query.isLoading}
          isError={query.isError}
          error={query.error}
          onRetry={() => void query.refetch()}
        >
          {query.data?.length === 0 ? (
            <p className="rounded-3xl border border-line bg-white p-6 text-sm text-muted">
              Nothing in this filter.
            </p>
          ) : (
            <div className="space-y-3">
              {query.data?.map((item) => {
                const confirming = pendingDelete === item.id;
                return (
                  <article key={item.id} className="rounded-3xl border border-line bg-white p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-bold text-navy">{item.name}</p>
                        <p className="text-sm text-muted">{item.email}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge>{feedbackTypeLabel(item.type)}</Badge>
                        <Badge tone={statusTone(item.status)}>
                          {feedbackStatusLabel(item.status)}
                        </Badge>
                        <span className="text-xs font-semibold text-muted">
                          {formatDateTime(item.created_at)}
                        </span>
                      </div>
                    </div>
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-ink">
                      {item.message}
                    </p>
                    {item.submitted_by ? (
                      <p className="mt-2 text-xs font-semibold text-muted">Sent while signed in</p>
                    ) : null}
                    {canManage ? (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <label className="text-sm font-semibold text-muted">
                        <span className="sr-only">Status for {item.name}</span>
                        <select
                          className="h-10 rounded-xl border border-line bg-white px-3 text-sm font-semibold text-ink"
                          value={item.status}
                          disabled={update.isPending && update.variables?.id === item.id}
                          onChange={(event) =>
                            update.mutate({
                              id: item.id,
                              next: event.target.value as FeedbackStatus,
                            })
                          }
                        >
                          {feedbackStatuses.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      {confirming ? (
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-muted">Delete this message?</span>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setPendingDelete(null)}
                            disabled={remove.isPending}
                          >
                            Cancel
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            loading={remove.isPending && remove.variables === item.id}
                            onClick={() => remove.mutate(item.id)}
                          >
                            Delete
                          </Button>
                        </div>
                      ) : (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => setPendingDelete(item.id)}
                        >
                          Delete
                        </Button>
                      )}
                    </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )}
        </QueryState>
      </div>
    </div>
  );
}
