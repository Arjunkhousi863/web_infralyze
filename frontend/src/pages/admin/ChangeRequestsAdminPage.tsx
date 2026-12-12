import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { QueryState } from '@/components/ui/query-state';
import { Spinner } from '@/components/ui/spinner';
import { useChangeRequests } from '@/hooks/queries';
import { usePageTitle } from '@/hooks/use-page-title';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/lib/errors';
import { formatDateTime } from '@/lib/format';
import { changeRequestsService } from '@/services/change-requests.service';
import type { ChangeRequest, ChangeRequestData } from '@/types/change-requests';

const HIDDEN_KEYS = new Set(['id', 'created_at', 'updated_at', 'created_by', 'updated_by']);

function parseData(value: ChangeRequestData): Record<string, unknown> {
  if (value == null) return {};
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return {};
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
      return { value: parsed };
    } catch {
      return { value: trimmed };
    }
  }
  if (typeof value === 'object' && !Array.isArray(value)) return value;
  return { value };
}

function fieldLabel(key: string): string {
  return key
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatValue(value: unknown): string {
  if (value == null || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') {
    return new Intl.NumberFormat('en-IN').format(value);
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed || '—';
  }
  if (Array.isArray(value)) {
    if (!value.length) return '—';
    return value
      .map((item) => (typeof item === 'string' ? item : JSON.stringify(item)))
      .join(', ');
  }
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function actionLabel(action: string): string {
  const value = action.trim().toLowerCase();
  if (value === 'insert') return 'Add';
  if (value === 'update') return 'Edit';
  if (value === 'delete') return 'Delete';
  if (value === 'replace') return 'Replace';
  return action.replace(/[_-]+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function actionTone(action: string): string {
  const value = action.trim().toLowerCase();
  if (value === 'insert') return 'bg-emerald-100 text-emerald-800';
  if (value === 'update') return 'bg-sky-100 text-sky-800';
  if (value === 'delete') return 'bg-rose-100 text-rose-800';
  if (value === 'replace') return 'bg-violet-100 text-violet-800';
  return 'bg-slate-100 text-slate-700';
}

function statusLabel(status: string): string {
  return status.replace(/[_-]+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function statusClass(status: string): string {
  const value = status.trim().toLowerCase();
  if (value === 'approved') return 'text-emerald-600';
  if (value === 'rejected') return 'text-rose-600';
  if (value === 'failed') return 'text-amber-700';
  if (value === 'undone') return 'text-slate-500';
  if (value === 'pending') return 'text-sky-700';
  return 'text-muted';
}

function tableLabel(tableName: string): string {
  return tableName
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
    .replace(/\bItems?\b/i, (match) => match);
}

function requestTitle(item: ChangeRequest): string {
  if (item.summary?.trim()) return item.summary.trim();
  return `${actionLabel(item.action)} ${tableLabel(item.table_name)}`;
}

function buildDiffRows(item: ChangeRequest) {
  const before = parseData(item.old_data ?? null);
  const after = parseData(item.new_data ?? null);
  const keys = Array.from(new Set([...Object.keys(before), ...Object.keys(after)])).filter(
    (key) => !HIDDEN_KEYS.has(key),
  );

  const action = item.action.trim().toLowerCase();
  const showBefore = action !== 'insert' && Object.keys(before).length > 0;
  const showAfter = action !== 'delete';

  const rows = keys
    .map((key) => {
      const left = before[key];
      const right = after[key];
      const leftText = formatValue(left);
      const rightText = formatValue(right);
      const changed =
        JSON.stringify(left ?? null) !== JSON.stringify(right ?? null) ||
        (showBefore && !showAfter) ||
        (!showBefore && showAfter);
      return { key, leftText, rightText, changed };
    })
    .filter((row) => {
      if (action === 'insert') return row.rightText !== '—';
      if (action === 'delete') return row.leftText !== '—';
      return row.changed || row.leftText !== '—' || row.rightText !== '—';
    });

  return { rows, showBefore, showAfter };
}

export function ChangeRequestsAdminPage() {
  usePageTitle('Change Requests');
  const pendingQuery = useChangeRequests({ status: 'pending', limit: 100 });
  const reviewedQuery = useChangeRequests({ limit: 100 });
  const toast = useToast();
  const client = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);

  const awaiting = pendingQuery.data ?? [];
  const recentlyReviewed = useMemo(() => {
    const rows = reviewedQuery.data ?? [];
    return rows.filter((item) => item.status.trim().toLowerCase() !== 'pending');
  }, [reviewedQuery.data]);

  const loading = pendingQuery.isLoading || reviewedQuery.isLoading;
  const error = pendingQuery.error || reviewedQuery.error;
  const isError = pendingQuery.isError || reviewedQuery.isError;

  async function refresh() {
    await client.invalidateQueries({ queryKey: ['change-requests'] });
  }

  const approve = useMutation({
    mutationFn: (id: string) => changeRequestsService.approve(id),
    onMutate: (id) => setBusyId(id),
    onSuccess: async () => {
      await refresh();
      toast('Change approved');
    },
    onError: (err) => toast(getErrorMessage(err), 'error'),
    onSettled: () => setBusyId(null),
  });

  const reject = useMutation({
    mutationFn: (id: string) => changeRequestsService.reject(id, {}),
    onMutate: (id) => setBusyId(id),
    onSuccess: async () => {
      await refresh();
      toast('Change rejected');
    },
    onError: (err) => toast(getErrorMessage(err), 'error'),
    onSettled: () => setBusyId(null),
  });

  const undo = useMutation({
    mutationFn: (id: string) => changeRequestsService.undo(id),
    onMutate: (id) => setBusyId(id),
    onSuccess: async () => {
      await refresh();
      toast('Change undone');
    },
    onError: (err) => toast(getErrorMessage(err), 'error'),
    onSettled: () => setBusyId(null),
  });

  const cancel = useMutation({
    mutationFn: (id: string) => changeRequestsService.cancel(id),
    onMutate: (id) => setBusyId(id),
    onSuccess: async () => {
      await refresh();
      toast('Change request cancelled');
    },
    onError: (err) => toast(getErrorMessage(err), 'error'),
    onSettled: () => setBusyId(null),
  });

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-2xl font-extrabold text-navy sm:text-3xl">Change Requests</h1>
      <p className="mt-1 max-w-3xl text-sm leading-6 text-muted sm:text-base">
        Maintainers propose content changes here. Review each request, then approve or reject it.
        Approved changes can be undone when it is still safe.
      </p>

      <QueryState
        isLoading={loading}
        isError={isError}
        error={error}
        onRetry={() => {
          void pendingQuery.refetch();
          void reviewedQuery.refetch();
        }}
      >
        <section className="mt-8">
          <h2 className="text-lg font-extrabold text-navy">
            Awaiting Review ({awaiting.length})
          </h2>
          {awaiting.length === 0 ? (
            <p className="mt-3 rounded-2xl border border-dashed border-line bg-white px-4 py-8 text-sm text-muted">
              Nothing is waiting.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {awaiting.map((item) => (
                <ChangeRequestCard
                  key={item.id}
                  item={item}
                  busy={busyId === item.id}
                  onApprove={() => approve.mutate(item.id)}
                  onReject={() => reject.mutate(item.id)}
                  onCancel={() => cancel.mutate(item.id)}
                />
              ))}
            </div>
          )}
        </section>

        <section className="mt-10">
          <h2 className="text-lg font-extrabold text-navy">Recently Reviewed</h2>
          {recentlyReviewed.length === 0 ? (
            <p className="mt-3 rounded-2xl border border-dashed border-line bg-white px-4 py-8 text-sm text-muted">
              No reviewed changes yet.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {recentlyReviewed.map((item) => (
                <ChangeRequestCard
                  key={item.id}
                  item={item}
                  busy={busyId === item.id}
                  onUndo={
                    item.status.trim().toLowerCase() === 'approved'
                      ? () => undo.mutate(item.id)
                      : undefined
                  }
                />
              ))}
            </div>
          )}
        </section>
      </QueryState>
    </div>
  );
}

function ChangeRequestCard({
  item,
  busy,
  onApprove,
  onReject,
  onCancel,
  onUndo,
}: {
  item: ChangeRequest;
  busy?: boolean;
  onApprove?: () => void;
  onReject?: () => void;
  onCancel?: () => void;
  onUndo?: () => void;
}) {
  const { rows, showBefore, showAfter } = buildDiffRows(item);
  const status = item.status.trim().toLowerCase();
  const pending = status === 'pending';

  return (
    <article className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                'inline-flex rounded-md px-2 py-0.5 text-xs font-bold',
                actionTone(item.action),
              )}
            >
              {actionLabel(item.action)}
            </span>
            <h3 className="text-sm font-bold text-navy sm:text-base">{requestTitle(item)}</h3>
          </div>
          <p className="mt-1 text-xs text-muted sm:text-sm">
            Requested by {item.requested_by_name?.trim() || 'Unknown'} ·{' '}
            {formatDateTime(item.created_at)}
          </p>
          {item.review_note?.trim() ? (
            <p className="mt-1 text-xs text-muted">Note: {item.review_note.trim()}</p>
          ) : null}
          {item.error?.trim() ? (
            <p className="mt-1 text-xs font-semibold text-rose-600">{item.error.trim()}</p>
          ) : null}
        </div>
        {!pending ? (
          <span className={cn('text-sm font-bold', statusClass(item.status))}>
            {statusLabel(item.status)}
          </span>
        ) : null}
      </div>

      {rows.length ? (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-line bg-slate-50/80 text-left text-[11px] font-bold uppercase tracking-[0.12em] text-muted">
                <th className="px-4 py-2 sm:px-5">Field</th>
                {showBefore ? <th className="px-4 py-2 sm:px-5">Before</th> : null}
                {showAfter ? <th className="px-4 py-2 sm:px-5">After</th> : null}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.key} className="border-b border-line last:border-b-0">
                  <td className="whitespace-nowrap px-4 py-2.5 font-semibold text-ink sm:px-5">
                    {fieldLabel(row.key)}
                  </td>
                  {showBefore ? (
                    <td
                      className={cn(
                        'px-4 py-2.5 text-muted sm:px-5',
                        row.changed && showAfter ? 'bg-rose-50/70 text-rose-800' : undefined,
                      )}
                    >
                      <span className="whitespace-pre-wrap break-words">{row.leftText}</span>
                    </td>
                  ) : null}
                  {showAfter ? (
                    <td
                      className={cn(
                        'px-4 py-2.5 text-ink sm:px-5',
                        row.changed && showBefore ? 'bg-emerald-50/70' : undefined,
                      )}
                    >
                      <span className="whitespace-pre-wrap break-words">{row.rightText}</span>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="px-4 py-4 text-sm text-muted sm:px-5">No field details available.</p>
      )}

      {pending || onUndo ? (
        <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3 sm:px-5">
          {pending ? (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={onApprove}
                className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-navy px-3 text-sm font-semibold text-white hover:bg-navy/90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy ? <Spinner className="h-3.5 w-3.5" /> : null}
                Approve
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={onReject}
                className="inline-flex h-9 items-center justify-center rounded-md border border-rose-300 bg-white px-3 text-sm font-semibold text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Reject
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={onCancel}
                className="inline-flex h-9 items-center justify-center rounded-md border border-line bg-white px-3 text-sm font-semibold text-ink hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Cancel
              </button>
            </>
          ) : null}
          {onUndo ? (
            <button
              type="button"
              disabled={busy}
              onClick={onUndo}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-line bg-white px-3 text-sm font-semibold text-ink hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? <Spinner className="h-3.5 w-3.5" /> : null}
              Undo
            </button>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
