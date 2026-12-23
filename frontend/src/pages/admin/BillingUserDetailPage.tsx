import { Link, useParams } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { QueryState } from '@/components/ui/query-state';
import { useAdminUserBilling, useProjectCategories } from '@/hooks/queries';
import { usePageTitle } from '@/hooks/use-page-title';
import { formatInrFromPaise, paymentStatusTone } from '@/lib/billing';
import { formatDateTime } from '@/lib/format';
import { useMemo } from 'react';

export function BillingUserDetailPage() {
  const { userId = '' } = useParams();
  usePageTitle('User billing');
  const query = useAdminUserBilling(userId);
  const categoriesQuery = useProjectCategories();
  const data = query.data;

  const categoryName = useMemo(() => {
    const map = new Map<string, string>();
    for (const category of categoriesQuery.data ?? []) {
      map.set(category.id, category.name);
    }
    return map;
  }, [categoriesQuery.data]);

  return (
    <div className="mx-auto max-w-6xl">
      <Link to="/admin/billing" className="text-sm font-semibold text-brand hover:underline">
        Back to billing
      </Link>
      <h1 className="mt-3 text-2xl font-extrabold text-navy">User billing</h1>
      <QueryState
        isLoading={query.isLoading}
        isError={query.isError}
        error={query.error}
        onRetry={() => void query.refetch()}
      >
        {data ? (
          <div className="mt-5 space-y-6">
            <section className="rounded-2xl border border-line bg-white p-5">
              <p className="text-lg font-extrabold text-navy">{data.user_name || 'User'}</p>
              <p className="mt-1 text-sm text-muted">{data.user_email || data.user_id}</p>
              <p className="mt-1 text-sm text-muted">
                {data.user_mobile || 'No mobile'} · {data.user_role || 'role unknown'}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Badge tone={data.has_active_paid_plan ? 'success' : 'neutral'}>
                  {data.has_active_paid_plan ? 'Active paid plan' : 'No active paid plan'}
                </Badge>
                <Badge tone={data.has_active_default_plan ? 'brand' : 'neutral'}>
                  {data.has_active_default_plan ? 'Active default plan' : 'No active default plan'}
                </Badge>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {Object.keys(data.active_versions_by_category).length === 0 ? (
                  <p className="text-sm text-muted">No unlocked versions.</p>
                ) : (
                  Object.entries(data.active_versions_by_category).map(([categoryId, versions]) => (
                    <span
                      key={categoryId}
                      className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-ink"
                    >
                      {categoryId === 'global'
                        ? 'Global'
                        : categoryName.get(categoryId) || categoryId}
                      : v{versions.join(', v')}
                    </span>
                  ))
                )}
              </div>
            </section>

            <section>
              <h2 className="text-lg font-extrabold text-navy">Payments</h2>
              {data.payments.length === 0 ? (
                <p className="mt-3 rounded-2xl border border-dashed border-line bg-white px-4 py-8 text-sm text-muted">
                  No payments for this user.
                </p>
              ) : (
                <div className="mt-3 overflow-x-auto rounded-2xl border border-line bg-white">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="border-b border-line bg-slate-50/80 text-left text-[11px] font-bold uppercase tracking-[0.12em] text-muted">
                        <th className="px-4 py-3">Plan</th>
                        <th className="px-4 py-3">Amount</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Paid at</th>
                        <th className="px-4 py-3">Expiry</th>
                        <th className="px-4 py-3">Plan active</th>
                        <th className="px-4 py-3">Razorpay</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.payments.map((payment) => (
                        <tr key={payment.id} className="border-b border-line last:border-b-0">
                          <td className="px-4 py-3">
                            <Link
                              to={`/admin/billing/payments/${payment.id}`}
                              className="font-semibold text-navy hover:underline"
                            >
                              {payment.plan_name || payment.plan_code || 'Plan'}
                            </Link>
                          </td>
                          <td className="px-4 py-3 font-semibold">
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
                          <td className="px-4 py-3 text-xs text-muted">
                            <p>{payment.razorpay_order_id}</p>
                            <p>{payment.razorpay_payment_id || '—'}</p>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section>
              <h2 className="text-lg font-extrabold text-navy">Entitlements</h2>
              {data.entitlements.length === 0 ? (
                <p className="mt-3 rounded-2xl border border-dashed border-line bg-white px-4 py-8 text-sm text-muted">
                  No entitlements for this user.
                </p>
              ) : (
                <div className="mt-3 overflow-x-auto rounded-2xl border border-line bg-white">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="border-b border-line bg-slate-50/80 text-left text-[11px] font-bold uppercase tracking-[0.12em] text-muted">
                        <th className="px-4 py-3">Plan</th>
                        <th className="px-4 py-3">Type</th>
                        <th className="px-4 py-3">Versions</th>
                        <th className="px-4 py-3">Starts</th>
                        <th className="px-4 py-3">Expires</th>
                        <th className="px-4 py-3">Active</th>
                        <th className="px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.entitlements.map((item) => (
                        <tr key={item.id} className="border-b border-line last:border-b-0">
                          <td className="px-4 py-3 font-semibold text-ink">
                            {item.plan_name || item.plan_code || 'Plan'}
                          </td>
                          <td className="px-4 py-3">
                            <Badge tone={item.is_paid_plan ? 'brand' : 'neutral'}>
                              {item.is_paid_plan ? 'Paid' : 'Default / free'}
                            </Badge>
                          </td>
                          <td className="px-4 py-3">{item.unlocked_versions.join(', ')}</td>
                          <td className="px-4 py-3 text-muted">{formatDateTime(item.starts_at)}</td>
                          <td className="px-4 py-3 text-muted">{formatDateTime(item.expires_at)}</td>
                          <td className="px-4 py-3">
                            <Badge tone={item.is_currently_active ? 'success' : 'neutral'}>
                              {item.is_currently_active ? 'Yes' : 'No'}
                            </Badge>
                          </td>
                          <td className="px-4 py-3">{item.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        ) : null}
      </QueryState>
    </div>
  );
}
