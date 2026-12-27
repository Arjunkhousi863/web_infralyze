import { useQueryClient } from '@tanstack/react-query';
import { Check, Lock, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Container, PageHeader } from '@/components/layout/page';
import { Badge } from '@/components/ui/badge';
import { QueryState } from '@/components/ui/query-state';
import { Spinner } from '@/components/ui/spinner';
import {
  queryKeys,
  useBillingCheckoutConfig,
  useBillingPlans,
  useMyBillingEntitlements,
  useMyBillingPayments,
  usePlanAccessCatalog,
  useProjectCategories,
} from '@/hooks/queries';
import { useAuth } from '@/hooks/use-auth';
import { usePlanAccess } from '@/hooks/use-plan-access';
import { usePageTitle } from '@/hooks/use-page-title';
import { useToast } from '@/hooks/use-toast';
import {
  checkoutErrorMessage,
  formatInrFromPaise,
  isFreeOrDefaultPlan,
  paymentStatusTone,
  shouldSendToLogin,
} from '@/lib/billing';
import { cn } from '@/lib/cn';
import { describePlanAccess, planAccessLines } from '@/lib/plan-access';
import { formatDateTime, fullName } from '@/lib/format';
import { loadRazorpayCheckout, openRazorpayCheckout } from '@/lib/razorpay';
import { billingService } from '@/services/billing.service';
import type { BillingPlan } from '@/types/billing';

function planStatus(plan: BillingPlan): 'owned' | 'eligible' | 'locked' | 'included' {
  if (isFreeOrDefaultPlan(plan)) return 'included';
  if (plan.already_owned) return 'owned';
  if (plan.user_eligible === false) return 'locked';
  return 'eligible';
}

export function PlansPage() {
  usePageTitle('Pricing');
  const { user, status } = useAuth();
  const planAccess = usePlanAccess();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const toast = useToast();
  const client = useQueryClient();
  const signedIn = status === 'authenticated';
  const focusPlanIds = useMemo(
    () =>
      (searchParams.get('plans') || '')
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean),
    [searchParams],
  );
  const returnTo = searchParams.get('next') || '';
  const plansQuery = useBillingPlans(status !== 'loading', signedIn);
  const accessCatalogQuery = usePlanAccessCatalog(status !== 'loading');
  const checkoutQuery = useBillingCheckoutConfig(status !== 'loading');
  const entitlementsQuery = useMyBillingEntitlements(signedIn);
  const paymentsQuery = useMyBillingPayments(signedIn);
  const categoriesQuery = useProjectCategories();
  const [payingPlanId, setPayingPlanId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const successHandled = useRef(false);
  const failureRecorded = useRef(false);

  const categoryName = useMemo(() => {
    const map = new Map<string, string>();
    for (const category of categoriesQuery.data ?? []) {
      map.set(category.id, category.name);
    }
    return map;
  }, [categoriesQuery.data]);

  const plans = useMemo(() => {
    const rows = [...(plansQuery.data ?? [])];
    rows.sort((a, b) => a.price_paise - b.price_paise || a.name.localeCompare(b.name));
    return rows;
  }, [plansQuery.data]);

  const paidPlans = useMemo(
    () => plans.filter((plan) => !isFreeOrDefaultPlan(plan)),
    [plans],
  );

  const entitlements = entitlementsQuery.data;
  const payments = paymentsQuery.data ?? [];
  const accessByPlan = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const plan of accessCatalogQuery.data?.plans ?? []) {
      map.set(plan.plan_id, describePlanAccess(plan));
    }
    return map;
  }, [accessCatalogQuery.data]);

  useEffect(() => {
    void loadRazorpayCheckout().catch(() => {
      setNotice('Razorpay checkout could not load. Refresh the page and try again.');
    });
  }, []);

  function sendToLogin() {
    const next = `/plans${searchParams.toString() ? `?${searchParams.toString()}` : ''}`;
    navigate(`/login?next=${encodeURIComponent(next)}`);
  }

  async function refreshAccess() {
    await Promise.all([
      client.invalidateQueries({ queryKey: queryKeys.billingPlans }),
      client.invalidateQueries({ queryKey: queryKeys.myBillingEntitlements }),
      client.invalidateQueries({ queryKey: queryKeys.myBillingPayments }),
      client.invalidateQueries({ queryKey: ['billing', 'viewer-access'] }),
      client.invalidateQueries({ queryKey: queryKeys.planAccessCatalog }),
      planAccess.refresh(),
    ]);
    await client.fetchQuery({
      queryKey: ['billing', 'viewer-access', signedIn ? 'user' : 'guest'],
      queryFn: () => (signedIn ? billingService.myAccess() : billingService.guestAccess()),
    });
    if (signedIn) {
      await client.fetchQuery({
        queryKey: queryKeys.myBillingEntitlements,
        queryFn: () => billingService.myEntitlements(),
      });
    }
  }

  async function recordFailed(orderId: string, reason: string) {
    if (successHandled.current) return;
    try {
      await billingService.markPaymentFailed({
        razorpay_order_id: orderId,
        reason,
      });
    } catch (error) {
      if (shouldSendToLogin(error)) {
        sendToLogin();
        return;
      }
    }
  }

  async function buyPlan(plan: BillingPlan) {
    if (!signedIn) {
      sendToLogin();
      return;
    }
    if (isFreeOrDefaultPlan(plan) || plan.already_owned) return;
    if (plan.user_eligible === false) {
      setNotice(
        plan.requires_version != null
          ? `This plan is locked until version ${plan.requires_version} is active.`
          : 'This plan is not available for your account yet.',
      );
      return;
    }

    setNotice(null);
    setPayingPlanId(plan.id);
    successHandled.current = false;
    failureRecorded.current = false;
    let orderId: string | null = null;

    try {
      const order = await billingService.createOrder({ plan_id: plan.id });
      orderId = order.razorpay_order_id;
      const keyId = order.razorpay_key_id || checkoutQuery.data?.razorpay_key_id;
      if (!keyId) {
        throw new Error('Razorpay public key is missing. Try again in a moment.');
      }

      await openRazorpayCheckout({
        order: { ...order, razorpay_key_id: keyId },
        keyId,
        prefill: {
          name: fullName(user?.first_name, user?.last_name),
          email: user?.email || undefined,
          contact: user?.mobile || undefined,
        },
        onSuccess: async (response) => {
          successHandled.current = true;
          try {
            await billingService.verifyPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            await refreshAccess();
            toast('Payment verified. Your plan is now active.');
            setNotice(null);
            if (returnTo.startsWith('/')) navigate(returnTo);
          } catch (error) {
            if (shouldSendToLogin(error)) {
              sendToLogin();
              return;
            }
            const message = checkoutErrorMessage(error, 'verify');
            setNotice(message);
            toast(message, 'error');
          } finally {
            setPayingPlanId(null);
          }
        },
        onFailed: async (response) => {
          if (successHandled.current) return;
          const description =
            response.error?.description?.trim() ||
            response.error?.reason?.trim() ||
            'Payment failed';
          failureRecorded.current = true;
          await recordFailed(order.razorpay_order_id, description);
          setNotice(description);
          toast(description, 'error');
        },
        onDismiss: async () => {
          if (successHandled.current) {
            setPayingPlanId(null);
            return;
          }
          if (!failureRecorded.current) {
            await recordFailed(order.razorpay_order_id, 'Checkout closed by user');
            setNotice('Payment cancelled');
            toast('Payment cancelled', 'error');
          }
          setPayingPlanId(null);
        },
      });
    } catch (error) {
      setPayingPlanId(null);
      if (orderId && !successHandled.current) {
        await recordFailed(orderId, 'Checkout could not be opened');
      }
      if (shouldSendToLogin(error)) {
        sendToLogin();
        return;
      }
      const message = checkoutErrorMessage(error, 'order');
      setNotice(message);
      toast(message, 'error');
    }
  }

  return (
    <div>
      <PageHeader
        title="Pricing"
        subtitle="Plans unlock versions and selected library content for a fixed period. Pay securely with Razorpay, then return to the page you opened."
      />

      <Container className="py-8 sm:py-10">
        {status === 'loading' ? (
          <div className="flex justify-center py-20 text-muted">
            <Spinner />
          </div>
        ) : (
          <>
            {!signedIn ? (
              <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/60 px-4 py-3 text-sm sm:px-5">
                <span className="inline-flex items-center gap-3 font-medium text-ink">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white text-brand ring-1 ring-blue-200">
                    <Sparkles size={16} />
                  </span>
                  Log in to check eligibility and buy a plan.
                </span>
                <Link
                  to={`/login?next=${encodeURIComponent(`/plans${searchParams.toString() ? `?${searchParams.toString()}` : ''}`)}`}
                  className="inline-flex h-9 items-center justify-center rounded-lg bg-navy px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-dark"
                >
                  Log in
                </Link>
              </div>
            ) : null}

            {notice ? (
              <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
                {notice}
              </div>
            ) : null}

            {checkoutQuery.isError ? (
              <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                Checkout is unavailable right now. {checkoutErrorMessage(checkoutQuery.error, 'load')}
              </div>
            ) : null}

            <QueryState
              isLoading={plansQuery.isLoading}
              isError={plansQuery.isError}
              error={plansQuery.error}
              onRetry={() => void plansQuery.refetch()}
            >
              {plans.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center text-sm text-muted">
                  No plans are available right now. Check back after an admin publishes one.
                </p>
              ) : (
                <div className="space-y-5">
                  <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                  {plans.map((plan) => {
                    const state = planStatus(plan);
                    const paying = payingPlanId === plan.id;
                    const included = state === 'included';
                    return (
                      <article
                        key={plan.id}
                        className={cn(
                          'group relative flex flex-col overflow-hidden rounded-xl border bg-white p-6 shadow-[0_1px_3px_rgba(15,23,42,0.06)] transition duration-200 ease-out hover:-translate-y-1 sm:p-7',
                          focusPlanIds.includes(plan.id) && 'ring-2 ring-brand ring-offset-2',
                          state === 'owned' || included
                            ? 'border-emerald-200 hover:border-emerald-400 hover:shadow-[0_14px_30px_-14px_rgba(5,150,105,0.35)]'
                            : plan.is_upgrade_plan
                              ? 'border-blue-300 hover:border-brand hover:shadow-[0_14px_30px_-14px_rgba(29,78,216,0.4)]'
                              : 'border-blue-200 hover:border-brand hover:shadow-[0_14px_30px_-14px_rgba(29,78,216,0.35)]',
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            'absolute inset-x-0 top-0 h-1',
                            state === 'owned' || included
                              ? 'bg-emerald-500'
                              : plan.is_upgrade_plan
                                ? 'bg-brand'
                                : 'bg-navy',
                          )}
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          {included ? (
                            <Badge>Default plan</Badge>
                          ) : (
                            <Badge tone={plan.is_upgrade_plan ? 'brand' : 'neutral'}>
                              {plan.is_upgrade_plan ? 'Upgrade' : 'Base plan'}
                            </Badge>
                          )}
                          {state === 'owned' || (included && signedIn) ? (
                            <Badge tone="success">Active</Badge>
                          ) : null}
                          {state === 'locked' ? <Badge tone="warning">Locked</Badge> : null}
                        </div>

                        <h2 className="mt-4 text-lg font-bold tracking-tight text-navy">{plan.name}</h2>
                        <p className="mt-1 text-sm font-medium text-muted">
                          Available across the library
                        </p>
                        {plan.description?.trim() ? (
                          <p className="mt-3 text-sm leading-6 text-ink/80">{plan.description.trim()}</p>
                        ) : null}

                        <div className="mt-6 border-y border-line py-5">
                          <p className="text-3xl font-bold tracking-tight text-navy sm:text-[2rem]">
                            {included ? 'Free' : formatInrFromPaise(plan.price_paise, plan.currency)}
                          </p>
                          <p className="mt-1 text-sm text-muted">
                            {included
                              ? 'Included for every user'
                              : `${plan.duration_days} days access`}
                          </p>
                        </div>

                        <ul className="mt-5 space-y-3 text-sm text-ink">
                          <li className="flex items-start gap-3">
                            <span className="mt-px grid h-5 w-5 shrink-0 place-items-center rounded-md bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
                              <Check size={13} strokeWidth={3} />
                            </span>
                            <span>
                              Unlocks version{plan.unlocks_versions.length > 1 ? 's' : ''}{' '}
                              <span className="font-semibold text-navy">{plan.unlocks_versions.join(', ')}</span>
                            </span>
                          </li>
                          {planAccessLines(plan, accessByPlan.get(plan.id)).map((line) => (
                            <li key={line} className="flex items-start gap-3">
                              <span className="mt-px grid h-5 w-5 shrink-0 place-items-center rounded-md bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
                                <Check size={13} strokeWidth={3} />
                              </span>
                              <span>{line}</span>
                            </li>
                          ))}
                          {plan.requires_version != null ? (
                            <li className="flex items-start gap-3">
                              <span className="mt-px grid h-5 w-5 shrink-0 place-items-center rounded-md bg-amber-50 text-amber-600 ring-1 ring-amber-100">
                                <Lock size={12} strokeWidth={2.5} />
                              </span>
                              <span>
                                Requires active version{' '}
                                <span className="font-semibold text-navy">{plan.requires_version}</span>
                              </span>
                            </li>
                          ) : (
                            <li className="flex items-start gap-3">
                              <span className="mt-px grid h-5 w-5 shrink-0 place-items-center rounded-md bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
                                <Check size={13} strokeWidth={3} />
                              </span>
                              {included ? 'Starting access for the library' : 'Available as a starting plan'}
                            </li>
                          )}
                        </ul>

                        <div className="mt-auto pt-7">
                          {included ? (
                            <button
                              type="button"
                              disabled
                              className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-emerald-50 text-sm font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200"
                            >
                              {signedIn ? 'Included with your account' : 'Included for every user'}
                            </button>
                          ) : state === 'owned' ? (
                            <button
                              type="button"
                              disabled
                              className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-emerald-50 text-sm font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200"
                            >
                              Plan active
                            </button>
                          ) : state === 'locked' ? (
                            <button
                              type="button"
                              disabled
                              className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-slate-50 px-3 text-center text-sm font-semibold text-muted ring-1 ring-inset ring-slate-200"
                            >
                              {plan.requires_version != null
                                ? `Locked until version ${plan.requires_version} is active`
                                : 'Not available for this account'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={paying || payingPlanId != null}
                              onClick={() => void buyPlan(plan)}
                              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-navy text-sm font-semibold text-white transition-colors hover:bg-brand disabled:opacity-60"
                            >
                              {paying ? <Spinner className="h-4 w-4" /> : null}
                              {paying ? 'Opening checkout…' : signedIn ? 'Pay' : 'Log in to pay'}
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
                {paidPlans.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-4 text-sm text-muted">
                    Paid plans will appear here when an admin publishes one. Your default plan stays included.
                  </p>
                ) : null}
                </div>
              )}
            </QueryState>

            {signedIn ? (
              <div className="mt-14 space-y-10 border-t border-line pt-10">
                <section>
                  <h2 className="text-lg font-bold tracking-tight text-navy">Your access</h2>
                  <p className="mt-1 text-sm text-muted">
                    Unlocked versions and current entitlements for this account.
                  </p>
                  <QueryState
                    isLoading={entitlementsQuery.isLoading}
                    isError={entitlementsQuery.isError}
                    error={entitlementsQuery.error}
                    onRetry={() => void entitlementsQuery.refetch()}
                  >
                    {entitlements ? (
                      <div className="mt-4 space-y-4">
                        <div className="rounded-xl border border-line bg-white p-4 sm:p-5">
                          {Object.keys(entitlements.active_versions_by_category).length === 0 ? (
                            <p className="text-sm text-muted">No versions are unlocked yet.</p>
                          ) : (
                            <div className="flex flex-wrap gap-2">
                              {Object.entries(entitlements.active_versions_by_category).map(
                                ([categoryId, versions]) => (
                                  <span
                                    key={categoryId}
                                    className="rounded-md bg-blue-50 px-3 py-1.5 text-xs font-semibold text-brand-dark ring-1 ring-inset ring-blue-100"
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

                        {(entitlements.entitlements?.length ?? 0) === 0 ? (
                          <p className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-8 text-sm text-muted">
                            No entitlements on this account yet.
                          </p>
                        ) : (
                          <div className="overflow-x-auto rounded-xl border border-line bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
                            <table className="min-w-full text-sm">
                              <thead>
                                <tr className="border-b border-line bg-surface text-left text-xs font-semibold text-muted">
                                  <th className="px-4 py-3">Versions</th>
                                  <th className="px-4 py-3">Starts</th>
                                  <th className="px-4 py-3">Expires</th>
                                  <th className="px-4 py-3">Status</th>
                                </tr>
                              </thead>
                              <tbody>
                                {entitlements.entitlements.map((item) => (
                                  <tr key={item.id} className="border-b border-line transition-colors last:border-b-0 hover:bg-slate-50/70">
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
                                    <td className="px-4 py-3 text-muted">
                                      {formatDateTime(item.starts_at)}
                                    </td>
                                    <td className="px-4 py-3 text-muted">
                                      {formatDateTime(item.expires_at)}
                                    </td>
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
                  <h2 className="text-lg font-bold tracking-tight text-navy">Payment history</h2>
                  <QueryState
                    isLoading={paymentsQuery.isLoading}
                    isError={paymentsQuery.isError}
                    error={paymentsQuery.error}
                    onRetry={() => void paymentsQuery.refetch()}
                  >
                    {payments.length === 0 ? (
                      <p className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white px-4 py-8 text-sm text-muted">
                        No payments yet. Paid plans appear here after checkout.
                      </p>
                    ) : (
                      <div className="mt-4 overflow-x-auto rounded-xl border border-line bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
                        <table className="min-w-full text-sm">
                          <thead>
                            <tr className="border-b border-line bg-surface text-left text-xs font-semibold text-muted">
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
                              <tr key={payment.id} className="border-b border-line transition-colors last:border-b-0 hover:bg-slate-50/70">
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
                                  <Badge tone={paymentStatusTone(payment.status)}>
                                    {payment.status}
                                  </Badge>
                                </td>
                                <td className="px-4 py-3 text-muted">
                                  {formatDateTime(payment.paid_at)}
                                </td>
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
              </div>
            ) : null}
          </>
        )}
      </Container>
    </div>
  );
}
