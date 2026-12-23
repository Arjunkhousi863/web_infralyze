import { Link, useParams } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { QueryState } from '@/components/ui/query-state';
import { useAdminBillingPayment } from '@/hooks/queries';
import { usePageTitle } from '@/hooks/use-page-title';
import { formatInrFromPaise, paymentStatusTone } from '@/lib/billing';
import { formatDateTime } from '@/lib/format';

export function BillingPaymentDetailPage() {
  const { paymentId = '' } = useParams();
  usePageTitle('Payment detail');
  const query = useAdminBillingPayment(paymentId);
  const payment = query.data;

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/admin/billing" className="text-sm font-semibold text-brand hover:underline">
        Back to billing
      </Link>
      <h1 className="mt-3 text-2xl font-extrabold text-navy">Payment detail</h1>
      <QueryState
        isLoading={query.isLoading}
        isError={query.isError}
        error={query.error}
        onRetry={() => void query.refetch()}
      >
        {payment ? (
          <section className="mt-5 space-y-4 rounded-2xl border border-line bg-white p-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={paymentStatusTone(payment.status)}>{payment.status}</Badge>
              <Badge tone={payment.is_plan_active ? 'success' : 'neutral'}>
                {payment.is_plan_active ? 'Plan active' : 'Plan inactive'}
              </Badge>
            </div>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="font-semibold text-muted">User</dt>
                <dd className="mt-1">
                  <Link
                    to={`/admin/billing/users/${payment.user_id}`}
                    className="font-semibold text-navy hover:underline"
                  >
                    {payment.user_name || payment.user_id}
                  </Link>
                  <p className="text-muted">{payment.user_email || '—'}</p>
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-muted">Plan</dt>
                <dd className="mt-1 font-semibold text-ink">
                  {payment.plan_name || payment.plan_code || payment.plan_id}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-muted">Amount</dt>
                <dd className="mt-1 font-semibold text-ink">
                  {formatInrFromPaise(payment.amount_paise, payment.currency)}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-muted">Paid at</dt>
                <dd className="mt-1 text-ink">{formatDateTime(payment.paid_at)}</dd>
              </div>
              <div>
                <dt className="font-semibold text-muted">Entitlement expiry</dt>
                <dd className="mt-1 text-ink">{formatDateTime(payment.entitlement_expires_at)}</dd>
              </div>
              <div>
                <dt className="font-semibold text-muted">Created</dt>
                <dd className="mt-1 text-ink">{formatDateTime(payment.created_at)}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="font-semibold text-muted">Razorpay order id</dt>
                <dd className="mt-1 break-all text-ink">{payment.razorpay_order_id}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="font-semibold text-muted">Razorpay payment id</dt>
                <dd className="mt-1 break-all text-ink">{payment.razorpay_payment_id || '—'}</dd>
              </div>
              {payment.failure_reason ? (
                <div className="sm:col-span-2">
                  <dt className="font-semibold text-muted">Failure reason</dt>
                  <dd className="mt-1 text-rose-700">{payment.failure_reason}</dd>
                </div>
              ) : null}
            </dl>
          </section>
        ) : null}
      </QueryState>
    </div>
  );
}
