import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlanAccessEditor } from '@/components/admin/plan-access-editor';
import { Badge } from '@/components/ui/badge';
import { QueryState } from '@/components/ui/query-state';
import { Spinner } from '@/components/ui/spinner';
import {
  useAdminBillingEntitlements,
  useAdminBillingPayments,
  useAdminBillingPlans,
  useAdminBillingSummary,
  queryKeys,
  useAdminPlanAccessCatalog,
  useAdminProjectCategories,
} from '@/hooks/queries';
import { usePageTitle } from '@/hooks/use-page-title';
import { usePermissions } from '@/hooks/use-permissions';
import { useToast } from '@/hooks/use-toast';
import { PERM } from '@/lib/permissions';
import { formatInrAmount, formatInrFromPaise, paymentStatusTone } from '@/lib/billing';
import { cn } from '@/lib/cn';
import { getErrorMessage, getHttpStatus } from '@/lib/errors';
import { formatDateTime } from '@/lib/format';
import { describePlanAccess } from '@/lib/plan-access';
import { billingService } from '@/services/billing.service';
import type { BillingPlan, BillingPlanCreate, BillingPlanUpdate } from '@/types/billing';

type TabKey = 'overview' | 'plans' | 'payments' | 'entitlements';
type PaymentFilter = 'all' | 'paid' | 'created' | 'failed' | 'refunded';

type PlanForm = {
  code: string;
  name: string;
  description: string;
  project_category_id: string;
  unlocks_versions: string;
  requires_version: string;
  price_inr: string;
  duration_days: string;
  is_active: boolean;
};

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: 'overview', label: 'Overview' },
  { key: 'plans', label: 'Plans' },
  { key: 'payments', label: 'Payments' },
  { key: 'entitlements', label: 'Entitlements' },
];

const PAYMENT_FILTERS: PaymentFilter[] = ['all', 'paid', 'created', 'failed', 'refunded'];

const blankForm = (): PlanForm => ({
  code: '',
  name: '',
  description: '',
  project_category_id: '',
  unlocks_versions: '1',
  requires_version: '',
  price_inr: '',
  duration_days: '30',
  is_active: true,
});

const fieldClass =
  'mt-1 h-10 w-full rounded-md border border-line bg-white px-3 text-sm outline-none focus:border-brand focus:ring-4 focus:ring-brand/15';

function parseVersions(value: string): number[] {
  const versions = value
    .split(/[,\s]+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => Number(part))
    .filter((num) => Number.isInteger(num) && num >= 1);
  return [...new Set(versions)].sort((a, b) => a - b);
}

function inrToPaise(value: string): number {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) throw new Error('Enter a valid price in INR');
  return Math.round(amount * 100);
}

function SummaryCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <article className="rounded-2xl border border-line bg-white p-4 sm:p-5">
      <p className="text-sm font-semibold text-muted">{label}</p>
      <p className="mt-2 text-3xl font-extrabold text-navy">{value}</p>
      {hint ? <p className="mt-2 text-xs font-semibold text-muted">{hint}</p> : null}
    </article>
  );
}

export function BillingAdminPage() {
  usePageTitle('Billing');
  const toast = useToast();
  const { can } = usePermissions();
  const canManageBilling = can(PERM.billingManage);
  const client = useQueryClient();
  const [tab, setTab] = useState<TabKey>('overview');
  const [paymentStatus, setPaymentStatus] = useState<PaymentFilter>('all');
  const [activeOnly, setActiveOnly] = useState(false);
  const plansQuery = useAdminBillingPlans();
  const summaryQuery = useAdminBillingSummary();
  const paymentsQuery = useAdminBillingPayments({
    status: paymentStatus === 'all' ? null : paymentStatus,
  });
  const allPaymentsQuery = useAdminBillingPayments({});
  const entitlementsQuery = useAdminBillingEntitlements({ active_only: activeOnly });
  const allEntitlementsQuery = useAdminBillingEntitlements({});
  const categoriesQuery = useAdminProjectCategories();
  const accessCatalogQuery = useAdminPlanAccessCatalog(tab === 'plans');
  const [form, setForm] = useState<PlanForm>(blankForm());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [accessPlan, setAccessPlan] = useState<BillingPlan | null>(null);

  const categoryName = useMemo(() => {
    const map = new Map<string, string>();
    for (const category of categoriesQuery.data ?? []) {
      map.set(category.id, category.name);
    }
    return map;
  }, [categoriesQuery.data]);

  const accessByPlan = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const plan of accessCatalogQuery.data?.plans ?? []) {
      map.set(plan.plan_id, describePlanAccess(plan));
    }
    return map;
  }, [accessCatalogQuery.data]);

  const purchasedPlanIds = useMemo(() => {
    const ids = new Set<string>();
    for (const payment of allPaymentsQuery.data ?? []) ids.add(payment.plan_id);
    for (const entitlement of allEntitlementsQuery.data ?? []) {
      if (entitlement.is_paid_plan) ids.add(entitlement.plan_id);
    }
    return ids;
  }, [allPaymentsQuery.data, allEntitlementsQuery.data]);

  async function refresh() {
    await Promise.all([
      client.invalidateQueries({ queryKey: ['admin', 'billing'] }),
      client.invalidateQueries({ queryKey: queryKeys.adminPlanAccessCatalog }),
      client.invalidateQueries({ queryKey: ['billing', 'plans'] }),
    ]);
  }

  function resetForm() {
    setForm(blankForm());
    setEditingId(null);
  }

  function editPlan(plan: BillingPlan) {
    setTab('plans');
    setEditingId(plan.id);
    setForm({
      code: plan.code,
      name: plan.name,
      description: plan.description ?? '',
      project_category_id: plan.project_category_id ?? '',
      unlocks_versions: plan.unlocks_versions.join(', '),
      requires_version: plan.requires_version != null ? String(plan.requires_version) : '',
      price_inr: String(plan.price_inr),
      duration_days: String(plan.duration_days),
      is_active: plan.is_active,
    });
  }

  const save = useMutation({
    mutationFn: async () => {
      const unlocks = parseVersions(form.unlocks_versions);
      if (!unlocks.length) throw new Error('Unlocks versions must include at least one number >= 1');
      const pricePaise = inrToPaise(form.price_inr);
      if (pricePaise < 100) throw new Error('Paid plans must be at least ₹1');
      const duration = Number(form.duration_days);
      if (!Number.isInteger(duration) || duration < 1) {
        throw new Error('Duration days must be a whole number >= 1');
      }
      const requires = form.requires_version.trim() ? Number(form.requires_version.trim()) : null;
      if (requires != null && (!Number.isInteger(requires) || requires < 1)) {
        throw new Error('Requires version must be a whole number >= 1');
      }

      if (editingId) {
        const input: BillingPlanUpdate = {
          name: form.name.trim(),
          description: form.description.trim() || null,
          unlocks_versions: unlocks,
          requires_version: requires,
          price_paise: pricePaise,
          duration_days: duration,
          is_active: form.is_active,
        };
        return billingService.adminUpdatePlan(editingId, input);
      }

      const code = form.code.trim();
      const name = form.name.trim();
      if (code.length < 2) throw new Error('Code is required');
      if (name.length < 2) throw new Error('Name is required');

      const input: BillingPlanCreate = {
        code,
        name,
        description: form.description.trim() || null,
        project_category_id: form.project_category_id || null,
        unlocks_versions: unlocks,
        requires_version: requires,
        price_paise: pricePaise,
        currency: 'INR',
        duration_days: duration,
        is_active: form.is_active,
      };
      return billingService.adminCreatePlan(input);
    },
    onSuccess: async () => {
      const wasEditing = Boolean(editingId);
      await refresh();
      resetForm();
      toast(wasEditing ? 'Plan updated' : 'Plan created');
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  const toggleActive = useMutation({
    mutationFn: (plan: BillingPlan) =>
      billingService.adminUpdatePlan(plan.id, { is_active: !plan.is_active }),
    onSuccess: async () => {
      await refresh();
      toast('Plan status updated');
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  const remove = useMutation({
    mutationFn: (planId: string) => billingService.adminDeletePlan(planId),
    onSuccess: async (result, planId) => {
      if (editingId === planId) resetForm();
      await refresh();
      toast(result.message || 'Plan deleted');
    },
    onError: (error) => {
      if (getHttpStatus(error) === 409) {
        toast(
          getErrorMessage(error) ||
            'This plan already has purchases. Deactivate it instead of deleting.',
          'error',
        );
        return;
      }
      toast(getErrorMessage(error), 'error');
    },
  });

  const summary = summaryQuery.data;

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-extrabold text-navy">Billing dashboard</h1>
      <p className="mt-1 max-w-3xl text-sm leading-6 text-muted">
        Track Razorpay payments, entitlements, and paid plans. Checkout uses the public key from the
        backend. The Razorpay secret never appears in this admin UI.
      </p>

      <div className="mt-5 flex flex-wrap gap-2">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={cn(
              'rounded-full px-4 py-2 text-sm font-semibold',
              tab === item.key ? 'bg-navy text-white' : 'border border-line bg-white text-ink hover:bg-slate-50',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'overview' ? (
        <section className="mt-6">
          <QueryState
            isLoading={summaryQuery.isLoading}
            isError={summaryQuery.isError}
            error={summaryQuery.error}
            onRetry={() => void summaryQuery.refetch()}
          >
            {summary ? (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                <SummaryCard label="Paid payments" value={summary.paid_payments} />
                <SummaryCard
                  label="Revenue"
                  value={formatInrAmount(summary.revenue_inr)}
                  hint={`${summary.revenue_paise} paise`}
                />
                <SummaryCard label="Failed payments" value={summary.failed_payments} />
                <SummaryCard label="Active entitlements" value={summary.active_entitlements} />
                <SummaryCard
                  label="Users with active paid plan"
                  value={summary.users_with_active_paid_plan}
                />
              </div>
            ) : null}
          </QueryState>
        </section>
      ) : null}

      {tab === 'plans' ? (
        <>
          {canManageBilling ? (
          <section className="mt-6 rounded-2xl border border-line bg-white p-5">
            <h2 className="text-lg font-extrabold text-navy">
              {editingId ? 'Edit paid plan' : 'Create paid plan'}
            </h2>
            <form
              className="mt-4 grid gap-3 md:grid-cols-2"
              onSubmit={(event) => {
                event.preventDefault();
                save.mutate();
              }}
            >
              <label className="text-sm font-semibold text-ink">
                Code
                <input
                  className={fieldClass}
                  value={form.code}
                  disabled={!!editingId}
                  onChange={(event) => setForm({ ...form, code: event.target.value })}
                  placeholder="roads_v1_299"
                  required={!editingId}
                />
              </label>
              <label className="text-sm font-semibold text-ink">
                Name
                <input
                  className={fieldClass}
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  placeholder="Roads V1 — 30 Days"
                  required
                />
              </label>
              <label className="text-sm font-semibold text-ink md:col-span-2">
                Description
                <textarea
                  className="mt-1 min-h-20 w-full rounded-md border border-line bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
                  value={form.description}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                />
              </label>
              <label className="text-sm font-semibold text-ink">
                Project category
                <select
                  className={fieldClass}
                  value={form.project_category_id}
                  disabled={!!editingId}
                  onChange={(event) => setForm({ ...form, project_category_id: event.target.value })}
                >
                  <option value="">Global / shared</option>
                  {(categoriesQuery.data ?? []).map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-semibold text-ink">
                Unlocks versions
                <input
                  className={fieldClass}
                  value={form.unlocks_versions}
                  onChange={(event) => setForm({ ...form, unlocks_versions: event.target.value })}
                  placeholder="1 or 1, 2"
                  required
                />
              </label>
              <label className="text-sm font-semibold text-ink">
                Requires version (upgrade only)
                <input
                  className={fieldClass}
                  value={form.requires_version}
                  onChange={(event) => setForm({ ...form, requires_version: event.target.value })}
                  placeholder="Leave blank for base plan"
                />
              </label>
              <label className="text-sm font-semibold text-ink">
                Price (INR)
                <input
                  className={fieldClass}
                  type="number"
                  min="1"
                  step="0.01"
                  value={form.price_inr}
                  onChange={(event) => setForm({ ...form, price_inr: event.target.value })}
                  required
                />
              </label>
              <label className="text-sm font-semibold text-ink">
                Duration (days)
                <input
                  className={fieldClass}
                  type="number"
                  min="1"
                  max="3650"
                  value={form.duration_days}
                  onChange={(event) => setForm({ ...form, duration_days: event.target.value })}
                  required
                />
              </label>
              <label className="flex items-center gap-2 text-sm font-semibold text-ink md:col-span-2">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(event) => setForm({ ...form, is_active: event.target.checked })}
                />
                Active (visible for purchase when eligible)
              </label>
              <div className="flex flex-wrap gap-2 md:col-span-2">
                <button
                  type="submit"
                  disabled={save.isPending}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-navy px-4 text-sm font-semibold text-white hover:bg-navy/90 disabled:opacity-60"
                >
                  {save.isPending ? <Spinner className="h-4 w-4" /> : null}
                  {editingId ? 'Save plan' : 'Create plan'}
                </button>
                {editingId ? (
                  <button
                    type="button"
                    className="inline-flex h-10 items-center justify-center rounded-md border border-line bg-white px-4 text-sm font-semibold text-ink hover:bg-slate-50"
                    onClick={resetForm}
                  >
                    Cancel edit
                  </button>
                ) : null}
              </div>
            </form>
          </section>
          ) : null}

          <section className="mt-8">
            <h2 className="text-lg font-extrabold text-navy">All plans</h2>
            <QueryState
              isLoading={plansQuery.isLoading}
              isError={plansQuery.isError}
              error={plansQuery.error}
              onRetry={() => void plansQuery.refetch()}
            >
              {(plansQuery.data?.length ?? 0) === 0 ? (
                <p className="mt-3 rounded-2xl border border-dashed border-line bg-white px-4 py-8 text-sm text-muted">
                  No plans yet. Create the first paid plan above.
                </p>
              ) : (
                <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-white">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="border-b border-line bg-slate-50/80 text-left text-[11px] font-bold uppercase tracking-[0.12em] text-muted">
                        <th className="px-4 py-3">Plan</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3">Versions</th>
                        <th className="px-4 py-3">Price</th>
                        <th className="px-4 py-3">Duration</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {plansQuery.data?.map((plan) => {
                        const hasPurchases = purchasedPlanIds.has(plan.id);
                        const lockedDefault = Boolean(plan.is_default) || plan.price_paise === 0;
                        return (
                          <tr key={plan.id} className="border-b border-line last:border-b-0">
                            <td className="px-4 py-3">
                              <p className="font-bold text-navy">{plan.name}</p>
                              <p className="text-xs text-muted">{plan.code}</p>
                              <div className="mt-1 flex flex-wrap gap-1">
                                {plan.is_default ? <Badge>Default / free</Badge> : null}
                                {plan.is_upgrade_plan ? (
                                  <Badge tone="brand">Upgrade</Badge>
                                ) : (
                                  <Badge>Base</Badge>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-muted">
                              {plan.project_category_id
                                ? categoryName.get(plan.project_category_id) ||
                                  plan.project_category_id
                                : 'Global'}
                            </td>
                            <td className="px-4 py-3">
                              <p>Unlocks: {plan.unlocks_versions.join(', ')}</p>
                              {plan.requires_version != null ? (
                                <p className="text-xs text-muted">Requires v{plan.requires_version}</p>
                              ) : null}
                              {(accessByPlan.get(plan.id) ?? []).length ? (
                                <p className="mt-1 text-xs text-muted">
                                  {accessByPlan.get(plan.id)?.join(' · ')}
                                </p>
                              ) : (
                                <p className="mt-1 text-xs text-muted">No section gating</p>
                              )}
                            </td>
                            <td className="px-4 py-3 font-semibold text-ink">
                              {formatInrFromPaise(plan.price_paise, plan.currency)}
                            </td>
                            <td className="px-4 py-3 text-muted">{plan.duration_days} days</td>
                            <td className="px-4 py-3">
                              <Badge tone={plan.is_active ? 'success' : 'neutral'}>
                                {plan.is_active ? 'Active' : 'Inactive'}
                              </Badge>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  className="rounded-md border border-line px-2.5 py-1.5 text-xs font-semibold hover:bg-slate-50"
                                  onClick={() => setAccessPlan(plan)}
                                >
                                  Plan access
                                </button>
                                {lockedDefault ? (
                                  <span className="text-xs font-semibold text-muted">
                                    Included for every user
                                  </span>
                                ) : canManageBilling ? (
                                  <>
                                    <button
                                      type="button"
                                      className="rounded-md border border-line px-2.5 py-1.5 text-xs font-semibold hover:bg-slate-50"
                                      onClick={() => editPlan(plan)}
                                    >
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      className="rounded-md border border-line px-2.5 py-1.5 text-xs font-semibold hover:bg-slate-50"
                                      disabled={toggleActive.isPending}
                                      onClick={() => toggleActive.mutate(plan)}
                                    >
                                      {plan.is_active ? 'Deactivate' : 'Activate'}
                                    </button>
                                    {hasPurchases ? (
                                      <span className="self-center text-xs font-semibold text-muted">
                                        Has purchases — deactivate instead of delete
                                      </span>
                                    ) : (
                                      <button
                                        type="button"
                                        className="rounded-md border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-60"
                                        disabled={remove.isPending}
                                        onClick={() => {
                                          const confirmed = window.confirm(
                                            `Delete plan "${plan.name}"? Plans with purchases cannot be deleted.`,
                                          );
                                          if (confirmed) remove.mutate(plan.id);
                                        }}
                                      >
                                        Delete
                                      </button>
                                    )}
                                  </>
                                ) : null}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </QueryState>
          </section>
        </>
      ) : null}

      {tab === 'payments' ? (
        <section className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold text-navy">Payments</h2>
            <div className="flex flex-wrap gap-2">
              {PAYMENT_FILTERS.map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setPaymentStatus(status)}
                  className={cn(
                    'rounded-full px-3 py-1.5 text-xs font-semibold capitalize',
                    paymentStatus === status
                      ? 'bg-navy text-white'
                      : 'border border-line bg-white text-ink hover:bg-slate-50',
                  )}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>
          <QueryState
            isLoading={paymentsQuery.isLoading}
            isError={paymentsQuery.isError}
            error={paymentsQuery.error}
            onRetry={() => void paymentsQuery.refetch()}
          >
            {(paymentsQuery.data?.length ?? 0) === 0 ? (
              <p className="mt-4 rounded-2xl border border-dashed border-line bg-white px-4 py-8 text-sm text-muted">
                No payments match this filter.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-white">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b border-line bg-slate-50/80 text-left text-[11px] font-bold uppercase tracking-[0.12em] text-muted">
                      <th className="px-4 py-3">User</th>
                      <th className="px-4 py-3">Plan</th>
                      <th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Plan active</th>
                      <th className="px-4 py-3">Expiry</th>
                      <th className="px-4 py-3">Razorpay</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paymentsQuery.data?.map((payment) => (
                      <tr key={payment.id} className="border-b border-line last:border-b-0">
                        <td className="px-4 py-3">
                          <Link
                            to={`/admin/billing/users/${payment.user_id}`}
                            className="font-semibold text-navy hover:underline"
                          >
                            {payment.user_name || 'User'}
                          </Link>
                          <p className="text-xs text-muted">{payment.user_email || payment.user_id}</p>
                        </td>
                        <td className="px-4 py-3">
                          <Link
                            to={`/admin/billing/payments/${payment.id}`}
                            className="font-semibold text-ink hover:underline"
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
                        <td className="px-4 py-3">
                          <Badge tone={payment.is_plan_active ? 'success' : 'neutral'}>
                            {payment.is_plan_active ? 'Yes' : 'No'}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-muted">
                          {formatDateTime(payment.entitlement_expires_at)}
                        </td>
                        <td className="px-4 py-3 text-xs text-muted">
                          <p>Order: {payment.razorpay_order_id}</p>
                          <p>Payment: {payment.razorpay_payment_id || '—'}</p>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </QueryState>
        </section>
      ) : null}

      {tab === 'entitlements' ? (
        <section className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold text-navy">Entitlements</h2>
            <label className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
              <input
                type="checkbox"
                checked={activeOnly}
                onChange={(event) => setActiveOnly(event.target.checked)}
              />
              Active only
            </label>
          </div>
          <QueryState
            isLoading={entitlementsQuery.isLoading}
            isError={entitlementsQuery.isError}
            error={entitlementsQuery.error}
            onRetry={() => void entitlementsQuery.refetch()}
          >
            {(entitlementsQuery.data?.length ?? 0) === 0 ? (
              <p className="mt-4 rounded-2xl border border-dashed border-line bg-white px-4 py-8 text-sm text-muted">
                No entitlements match this filter.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-white">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b border-line bg-slate-50/80 text-left text-[11px] font-bold uppercase tracking-[0.12em] text-muted">
                      <th className="px-4 py-3">User</th>
                      <th className="px-4 py-3">Plan</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Active</th>
                      <th className="px-4 py-3">Versions</th>
                      <th className="px-4 py-3">Starts</th>
                      <th className="px-4 py-3">Expires</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entitlementsQuery.data?.map((item) => (
                      <tr key={item.id} className="border-b border-line last:border-b-0">
                        <td className="px-4 py-3">
                          <Link
                            to={`/admin/billing/users/${item.user_id}`}
                            className="font-semibold text-navy hover:underline"
                          >
                            {item.user_name || 'User'}
                          </Link>
                          <p className="text-xs text-muted">{item.user_email || item.user_id}</p>
                        </td>
                        <td className="px-4 py-3 font-semibold text-ink">
                          {item.plan_name || item.plan_code || 'Plan'}
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={item.is_paid_plan ? 'brand' : 'neutral'}>
                            {item.is_paid_plan ? 'Paid' : 'Default / free'}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={item.is_currently_active ? 'success' : 'neutral'}>
                            {item.is_currently_active ? 'Yes' : 'No'}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">{item.unlocked_versions.join(', ')}</td>
                        <td className="px-4 py-3 text-muted">{formatDateTime(item.starts_at)}</td>
                        <td className="px-4 py-3 text-muted">{formatDateTime(item.expires_at)}</td>
                        <td className="px-4 py-3">{item.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </QueryState>
        </section>
      ) : null}

      {accessPlan ? (
        <PlanAccessEditor
          planId={accessPlan.id}
          planName={accessPlan.name}
          canManage={canManageBilling}
          onClose={() => setAccessPlan(null)}
          onSaved={() => {
            setAccessPlan(null);
            void refresh();
          }}
        />
      ) : null}
    </div>
  );
}
