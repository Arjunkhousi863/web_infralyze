import { useQueryClient } from '@tanstack/react-query';
import { Check, Lock, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Container, PageHeader } from '@/components/layout/page';
import { Badge } from '@/components/ui/badge';
import { QueryState } from '@/components/ui/query-state';
import { Spinner } from '@/components/ui/spinner';
import {
  queryKeys,
  useBillingCheckoutConfig,
  useBillingPlans,
  useProjectCategories,
} from '@/hooks/queries';
import { useAuth } from '@/hooks/use-auth';
import { usePageTitle } from '@/hooks/use-page-title';
import { useToast } from '@/hooks/use-toast';
import {
  checkoutErrorMessage,
  formatInrFromPaise,
  isFreeOrDefaultPlan,
  shouldSendToLogin,
} from '@/lib/billing';
import { cn } from '@/lib/cn';
import { fullName } from '@/lib/format';
import { loadRazorpayCheckout, openRazorpayCheckout } from '@/lib/razorpay';
import { billingService } from '@/services/billing.service';
import type { BillingPlan } from '@/types/billing';

function planStatus(plan: BillingPlan): 'owned' | 'eligible' | 'locked' {
  if (plan.already_owned) return 'owned';
  if (plan.user_eligible === false) return 'locked';
  return 'eligible';
}

export function PlansPage() {
  usePageTitle('Pricing');
  const { user, status } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const client = useQueryClient();
  const signedIn = status === 'authenticated';
  const plansQuery = useBillingPlans(null, status !== 'loading', signedIn);
  const checkoutQuery = useBillingCheckoutConfig(status !== 'loading');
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
    const rows = [...(plansQuery.data ?? [])].filter((plan) => !isFreeOrDefaultPlan(plan));
    rows.sort((a, b) => a.price_paise - b.price_paise || a.name.localeCompare(b.name));
    return rows;
  }, [plansQuery.data]);

  useEffect(() => {
    void loadRazorpayCheckout().catch(() => {
      setNotice('Razorpay checkout could not load. Refresh the page and try again.');
    });
  }, []);

  function sendToLogin() {
    navigate(`/login?next=${encodeURIComponent('/plans')}`);
  }

  async function refreshAccess() {
    await Promise.all([
      client.invalidateQueries({ queryKey: queryKeys.billingPlans() }),
      client.invalidateQueries({ queryKey: queryKeys.myBillingEntitlements }),
      client.invalidateQueries({ queryKey: queryKeys.myBillingPayments }),
    ]);
    await client.fetchQuery({
      queryKey: queryKeys.myBillingEntitlements,
      queryFn: () => billingService.myEntitlements(),
    });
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
    if (plan.already_owned) return;
    if (plan.user_eligible === false) {
      setNotice(
        plan.requires_version != null
          ? `This upgrade is locked until version ${plan.requires_version} is active.`
          : 'This upgrade is locked until the required version is active.',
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
        subtitle="Unlock SOR version access for a fixed period. Pick a plan, pay securely with Razorpay, and start using the library."
      />

      <Container className="py-8 sm:py-10">
        {status === 'loading' ? (
          <div className="flex justify-center py-20 text-muted">
            <Spinner />
          </div>
        ) : (
          <>
            {!signedIn ? (
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-4 py-3 text-sm">
                <span className="inline-flex items-center gap-2 text-ink">
                  <Sparkles className="text-brand" size={16} />
                  Log in to check eligibility and buy a plan.
                </span>
                <Link
                  to={`/login?next=${encodeURIComponent('/plans')}`}
                  className="inline-flex h-9 items-center justify-center rounded-full bg-navy px-4 text-sm font-semibold text-white hover:bg-navy/90"
                >
                  Log in
                </Link>
              </div>
            ) : (
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-4 py-3 text-sm">
                <span className="text-ink">
                  After payment, access unlocks only when verification succeeds.
                </span>
                <Link
                  to="/billing"
                  className="inline-flex h-9 items-center justify-center rounded-full border border-line px-4 text-sm font-semibold text-navy hover:bg-slate-50"
                >
                  My Plan
                </Link>
              </div>
            )}

            {notice ? (
              <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
                {notice}
              </div>
            ) : null}

            {checkoutQuery.isError ? (
              <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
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
                <p className="rounded-3xl border border-dashed border-line bg-white px-6 py-14 text-center text-sm text-muted">
                  No paid plans are available right now. Check back after an admin publishes one.
                </p>
              ) : (
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                  {plans.map((plan) => {
                    const state = planStatus(plan);
                    const paying = payingPlanId === plan.id;
                    return (
                      <article
                        key={plan.id}
                        className={cn(
                          'flex flex-col rounded-3xl border bg-white p-5 shadow-sm',
                          state === 'owned' ? 'border-emerald-200' : 'border-line',
                        )}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone={plan.is_upgrade_plan ? 'brand' : 'neutral'}>
                            {plan.is_upgrade_plan ? 'Upgrade' : 'Base plan'}
                          </Badge>
                          {state === 'owned' ? <Badge tone="success">Active</Badge> : null}
                          {state === 'locked' ? <Badge tone="warning">Locked</Badge> : null}
                        </div>

                        <h2 className="mt-3 text-xl font-extrabold text-navy">{plan.name}</h2>
                        <p className="mt-1 text-sm text-muted">
                          {plan.project_category_id
                            ? categoryName.get(plan.project_category_id) || 'Category plan'
                            : 'Global / shared content'}
                        </p>
                        {plan.description?.trim() ? (
                          <p className="mt-3 text-sm leading-6 text-ink">{plan.description.trim()}</p>
                        ) : null}

                        <p className="mt-5 text-3xl font-extrabold text-navy">
                          {formatInrFromPaise(plan.price_paise, plan.currency)}
                        </p>
                        <p className="mt-1 text-sm text-muted">{plan.duration_days} days access</p>

                        <ul className="mt-4 space-y-2 text-sm text-ink">
                          <li className="flex items-start gap-2">
                            <Check className="mt-0.5 shrink-0 text-emerald-600" size={16} />
                            Unlocks version{plan.unlocks_versions.length > 1 ? 's' : ''}{' '}
                            {plan.unlocks_versions.join(', ')}
                          </li>
                          {plan.requires_version != null ? (
                            <li className="flex items-start gap-2">
                              <Lock className="mt-0.5 shrink-0 text-amber-600" size={16} />
                              Requires active version {plan.requires_version}
                            </li>
                          ) : (
                            <li className="flex items-start gap-2">
                              <Check className="mt-0.5 shrink-0 text-emerald-600" size={16} />
                              Available as a starting plan
                            </li>
                          )}
                        </ul>

                        <div className="mt-auto pt-6">
                          {state === 'owned' ? (
                            <button
                              type="button"
                              disabled
                              className="inline-flex h-11 w-full items-center justify-center rounded-full bg-emerald-50 text-sm font-semibold text-emerald-700"
                            >
                              Plan active
                            </button>
                          ) : state === 'locked' ? (
                            <button
                              type="button"
                              disabled
                              className="inline-flex h-11 w-full items-center justify-center rounded-full bg-slate-100 px-3 text-center text-sm font-semibold text-muted"
                            >
                              Locked until version {plan.requires_version ?? 'required'} is active
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={paying || payingPlanId != null}
                              onClick={() => void buyPlan(plan)}
                              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-navy text-sm font-semibold text-white hover:bg-navy/90 disabled:opacity-60"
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
              )}
            </QueryState>
          </>
        )}
      </Container>
    </div>
  );
}
