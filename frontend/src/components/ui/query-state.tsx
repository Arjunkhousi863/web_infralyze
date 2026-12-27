import type { ReactNode } from 'react';
import { PlanAccessGate } from '@/components/billing/plan-access-gate';
import { Button } from '@/components/ui/button';
import { getErrorMessage } from '@/lib/errors';
import { getPlanRequiredDetail } from '@/lib/plan-access';
import { Spinner } from '@/components/ui/spinner';

export function QueryState({
  isLoading,
  isError,
  error,
  onRetry,
  children,
}: {
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  onRetry?: () => void;
  children: ReactNode;
}) {
  if (isLoading) {
    return (
      <div className="flex justify-center py-24 text-muted">
        <Spinner />
      </div>
    );
  }
  if (isError) {
    const planRequired = getPlanRequiredDetail(error);
    if (planRequired) return <PlanAccessGate detail={planRequired} onRetry={onRetry} />;
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h2 className="text-lg font-bold text-navy">This page could not load</h2>
        <p className="mt-2 text-sm text-muted">{getErrorMessage(error)}</p>
        {onRetry ? (
          <Button className="mt-5" onClick={onRetry}>
            Try again
          </Button>
        ) : null}
      </div>
    );
  }
  return children;
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center">
      <h2 className="text-lg font-bold text-navy">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">{body}</p>
    </div>
  );
}
