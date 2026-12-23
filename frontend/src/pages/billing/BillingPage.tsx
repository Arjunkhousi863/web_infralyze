import { Link, useNavigate } from 'react-router-dom';
import { Container, PageHeader } from '@/components/layout/page';
import { Badge } from '@/components/ui/badge';
import { QueryState } from '@/components/ui/query-state';
import { useMyBillingEntitlements, useMyBillingPayments, useProjectCategories } from '@/hooks/queries';
import { useAuth } from '@/hooks/use-auth';
import { usePageTitle } from '@/hooks/use-page-title';
import { formatInrFromPaise, paymentStatusTone, shouldSendToLogin } from '@/lib/billing';
import { formatDateTime } from '@/lib/format';
import { useEffect, useMemo } from 'react';

export function BillingPage() {
  usePageTitle('My Plan');
  const { status } = useAuth();
  const navigate = useNavigate();
  const signedIn = status === 'authenticated';
  const entitlementsQuery = useMyBillingEntitlements(signedIn);
  const paymentsQuery = useMyBillingPayments(signedIn);
  const categoriesQuery = useProjectCategories();

  const categoryName = useMemo(() => {
    const map = new Map<string, string>();
    for (const category of categoriesQuery.data ?? []) {
      map.set(category.id, category.name);
    }
    return map;
  }, [categoriesQuery.data]);

  useEffect(() => {
    const error = entitlementsQuery.error || paymentsQuery.error;
    if (error && shouldSendToLogin(error)) {
      navigate(`/login?next=${encodeURIComponent('/billing')}`, { replace: true });
    }
  }, [entitlementsQuery.error, paymentsQuery.error, navigate]);

  const entitlements = entitlementsQuery.data;
  const payments = paymentsQuery.data ?? [];
  const activeEntitlements = entitlements?.entitlements.filter((item) => item.is_currently_active) ?? [];

  return (
    <div>
      <PageHeader
        title="My Plan"
        subtitle="See unlocked versions, current access, and every Razorpay payment on this account."
      />

      <Container className="space-y-8 py-8 sm:py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">
            Paid access appears here only after payment verification succeeds.
          </p>
          <Link
            to="/plans"
            className="inline-flex h-10 items-center justify-center rounded-full bg-navy px-4 text-sm font-semibold text-white hover:bg-navy/90"
          >
            View plans
          </Link>
        </div>

        <section>
          <h2 className="text-lg font-extrabold text-navy">Unlocked versions</h2>
          <QueryState
            isLoading={entitlementsQuery.isLoading}
            isError={entitlementsQuery.isError}
            error={entitlementsQuery.error}
            onRetry={() => void entitlementsQuery.refetch()}
          >
            {entitlements ? (
              <div className="mt-4 space-y-4">
                <div className="rounded-2xl border border-line bg-white p-4">
                  {Object.keys(entitlements.active_versions_by_category).length === 0 ? (
                    <p className="text-sm text-muted">No versions are unlocked yet.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(entitlements.active_versions_by_category).map(
                        ([categoryId, versions]) => (
                          <span
                            key={categoryId}
                            className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-ink"
                          >
                            {categoryId === 'global'
                              ? 'Global'
                              : categoryName.get(categoryId) || categoryId}
                            : v{versions.join(', v')}
                          </span>
                        ),
                      )}
                    </div>
                  )}
                </div>

                {activeEntitlements.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-line bg-white px-4 py-8 text-sm text-muted">
                    No active entitlements on this account.
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-line bg-white">
                    <table className="min-w-full text-sm">
                      <thead>
                        <tr className="border-b border-line bg-slate-50/80 text-left text-[11px] font-bold uppercase tracking-[0.12em] text-muted">
                          <th className="px-4 py-3">Versions</th>
                          <th className="px-4 py-3">Starts</th>
                          <th className="px-4 py-3">Expires</th>
                          <th className="px-4 py-3">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {entitlements.entitlements.map((item) => (
                          <tr key={item.id} className="border-b border-line last:border-b-0">
                            <td className="px-4 py-3">
                              <p className="font-semibold text-ink">
                                {item.unlocked_versions.join(', ')}
                              </p>
                              <p className="text-xs text-muted">
                                {item.project_category_id
                                  ? categoryName.get(item.project_category_id) ||
                                    item.project_category_id
                                  : 'Global'}
                              </p>
                            </td>
                            <td className="px-4 py-3 text-muted">{formatDateTime(item.starts_at)}</td>
                            <td className="px-4 py-3 text-muted">{formatDateTime(item.expires_at)}</td>
                            <td className="px-4 py-3">
                              <Badge tone={item.is_currently_active ? 'success' : 'neutral'}>
                                {item.is_currently_active ? 'Active' : item.status}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : null}
          </QueryState>
        </section>

        <section>
          <h2 className="text-lg font-extrabold text-navy">Payment history</h2>
          <QueryState
            isLoading={paymentsQuery.isLoading}
            isError={paymentsQuery.isError}
            error={paymentsQuery.error}
            onRetry={() => void paymentsQuery.refetch()}
          >
            {payments.length === 0 ? (
              <p className="mt-4 rounded-2xl border border-dashed border-line bg-white px-4 py-8 text-sm text-muted">
                No payments yet. Choose a plan to start checkout.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-white">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b border-line bg-slate-50/80 text-left text-[11px] font-bold uppercase tracking-[0.12em] text-muted">
                      <th className="px-4 py-3">Plan</th>
                      <th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Paid at</th>
                      <th className="px-4 py-3">Expiry</th>
                      <th className="px-4 py-3">Plan active</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((payment) => (
                      <tr key={payment.id} className="border-b border-line last:border-b-0">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-ink">
                            {payment.plan_name || payment.plan_code || 'Plan'}
                          </p>
                          {payment.failure_reason ? (
                            <p className="text-xs text-rose-600">{payment.failure_reason}</p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 font-semibold text-ink">
                          {formatInrFromPaise(payment.amount_paise, payment.currency)}
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={paymentStatusTone(payment.status)}>{payment.status}</Badge>
                        </td>
                        <td className="px-4 py-3 text-muted">{formatDateTime(payment.paid_at)}</td>
                        <td className="px-4 py-3 text-muted">
                          {formatDateTime(payment.entitlement_expires_at)}
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={payment.is_plan_active ? 'success' : 'neutral'}>
                            {payment.is_plan_active ? 'Yes' : 'No'}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </QueryState>
        </section>
      </Container>
    </div>
  );
}
