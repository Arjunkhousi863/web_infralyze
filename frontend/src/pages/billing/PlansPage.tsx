import { useQueryClient } from '@tanstack/react-query';
import { Check, Lock, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Container, PageHeader } from '@/components/layout/page';
import { Badge } from '@/components/ui/badge';
import { QueryState } from '@/components/ui/query-state';
import { Spinner } from '@/components/ui/spinner';
import {
  queryKeys,
  useBillingPlans,
  useMyBillingEntitlements,
  useProjectCategories,
} from '@/hooks/queries';
import { useAuth } from '@/hooks/use-auth';
import { usePageTitle } from '@/hooks/use-page-title';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/lib/errors';
import { formatDateTime, fullName } from '@/lib/format';
import { openRazorpayCheckout } from '@/lib/razorpay';
import { billingService } from '@/services/billing.service';
import type { BillingPlan } from '@/types/billing';

function formatInr(paise: number, currency = 'INR'): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

function planStatus(plan: BillingPlan): 'owned' | 'eligible' | 'locked' {
  if (plan.already_owned) return 'owned';
  if (plan.user_eligible === false) return 'locked';
  return 'eligible';
}

export function PlansPage() {
  usePageTitle('Plans');
  const { user, status } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const client = useQueryClient();
  const signedIn = status === 'authenticated';
  const plansQuery = useBillingPlans(null, signedIn);
  const entitlementsQuery = useMyBillingEntitlements(signedIn);
  const categoriesQuery = useProjectCategories();
  const [payingPlanId, setPayingPlanId] = useState<string | null>(null);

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

  async function refresh() {
    await Promise.all([
      client.invalidateQueries({ queryKey: queryKeys.billingPlans() }),
      client.invalidateQueries({ queryKey: queryKeys.myBillingEntitlements }),
    ]);
  }

  async function buyPlan(plan: BillingPlan) {
    if (!signedIn) {
      navigate(`/login?next=${encodeURIComponent('/plans')}`);
      return;
    }
    setPayingPlanId(plan.id);
    try {
      const order = await billingService.createOrder({ plan_id: plan.id });
      await openRazorpayCheckout({
        order,
        prefill: {
          name: fullName(user?.first_name, user?.last_name),
          email: user?.email || undefined,
          contact: user?.mobile || undefined,
        },
        onSuccess: (response) => {
          void billingService
            .verifyPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            })
            .then(async (result) => {
              await refresh();
              toast(result.message || 'Payment successful. Access unlocked.');
            })
            .catch((error) => toast(getErrorMessage(error), 'error'))
            .finally(() => setPayingPlanId(null));
        },
        onDismiss: () => setPayingPlanId(null),
      });
    } catch (error) {
      setPayingPlanId(null);
      toast(getErrorMessage(error), 'error');
    }
  }

  const activeEntitlements =
    entitlementsQuery.data?.entitlements.filter((item) => item.is_currently_active) ?? [];

  return (
    <div>
      <PageHeader
        title="Plans"
        subtitle="Unlock SOR version access for a fixed period. Pick a plan, pay securely with Razorpay, and start using the library."
      />

      <Container className="py-8 sm:py-10">
        {status === 'loading' ? (
          <div className="flex justify-center py-20 text-muted">
            <Spinner />
          </div>
        ) : !signedIn ? (
          <div className="mx-auto max-w-xl rounded-3xl border border-line bg-white px-6 py-10 text-center shadow-sm">
            <Sparkles className="mx-auto text-brand" size={28} />
            <h2 className="mt-4 text-xl font-extrabold text-navy">Sign in to view plans</h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              Plans unlock versioned SOR content for your account. Log in or create an account to see
              prices, eligibility, and buy.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                to={`/login?next=${encodeURIComponent('/plans')}`}
                className="inline-flex h-11 items-center justify-center rounded-full bg-navy px-5 text-sm font-semibold text-white hover:bg-navy/90"
              >
                Log in
              </Link>
              <Link
                to={`/register?next=${encodeURIComponent('/plans')}`}
                className="inline-flex h-11 items-center justify-center rounded-full border border-line bg-white px-5 text-sm font-semibold text-ink hover:bg-slate-50"
              >
                Sign up
              </Link>
            </div>
          </div>
        ) : (
          <>
            {entitlementsQuery.data?.has_full_admin_access ? (
              <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                Your admin role already has full library access. You can still test purchases below.
              </div>
            ) : null}

            {activeEntitlements.length > 0 ? (
              <section className="mb-8 rounded-2xl border border-line bg-white p-5">
                <h2 className="text-base font-extrabold text-navy">Your active access</h2>
                <ul className="mt-3 space-y-2">
                  {activeEntitlements.map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface px-3 py-2 text-sm"
                    >
                      <span className="font-semibold text-ink">
                        {item.project_category_id
                          ? categoryName.get(item.project_category_id) || 'Category'
                          : 'Global'}{' '}
                        · v{item.unlocked_versions.join(', v')}
                      </span>
                      <span className="text-muted">
                        Until {formatDateTime(item.expires_at)}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <QueryState
              isLoading={plansQuery.isLoading}
              isError={plansQuery.isError}
              error={plansQuery.error}
              onRetry={() => void plansQuery.refetch()}
            >
              {plans.length === 0 ? (
                <p className="rounded-3xl border border-dashed border-line bg-white px-6 py-14 text-center text-sm text-muted">
                  No plans are available right now. Check back after an admin publishes one.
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
                          {state === 'owned' ? <Badge tone="success">Owned</Badge> : null}
                          {state === 'locked' ? <Badge tone="warning">Not eligible</Badge> : null}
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
                          {formatInr(plan.price_paise, plan.currency)}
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
                              Already unlocked
                            </button>
                          ) : state === 'locked' ? (
                            <button
                              type="button"
                              disabled
                              className="inline-flex h-11 w-full items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-muted"
                            >
                              Unlock prerequisite first
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={paying}
                              onClick={() => void buyPlan(plan)}
                              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-navy text-sm font-semibold text-white hover:bg-navy/90 disabled:opacity-60"
                            >
                              {paying ? <Spinner className="h-4 w-4" /> : null}
                              {paying ? 'Opening checkout…' : 'Buy with Razorpay'}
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
