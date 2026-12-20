import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { QueryState } from '@/components/ui/query-state';
import { Spinner } from '@/components/ui/spinner';
import {
  queryKeys,
  useAdminBillingPlans,
  useAdminProjectCategories,
  useMyBillingEntitlements,
} from '@/hooks/queries';
import { useAuth } from '@/hooks/use-auth';
import { usePageTitle } from '@/hooks/use-page-title';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/lib/errors';
import { formatDateTime, fullName } from '@/lib/format';
import { openRazorpayCheckout } from '@/lib/razorpay';
import { billingService } from '@/services/billing.service';
import type { BillingPlan, BillingPlanCreate, BillingPlanUpdate } from '@/types/billing';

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

const blankForm = (): PlanForm => ({
  code: 'roads_v1_299',
  name: 'Roads V1 — 30 Days',
  description: 'Unlock Road & Bridge SOR version 1 for 30 days. Dummy test plan at ₹299.',
  project_category_id: '',
  unlocks_versions: '1',
  requires_version: '',
  price_inr: '299',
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

function formatInr(paise: number, currency = 'INR'): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(paise / 100);
}

export function BillingAdminPage() {
  usePageTitle('Billing & Plans');
  const { user } = useAuth();
  const toast = useToast();
  const client = useQueryClient();
  const plansQuery = useAdminBillingPlans();
  const entitlementsQuery = useMyBillingEntitlements();
  const categoriesQuery = useAdminProjectCategories();
  const [form, setForm] = useState<PlanForm>(blankForm());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [payingPlanId, setPayingPlanId] = useState<string | null>(null);

  const categoryName = useMemo(() => {
    const map = new Map<string, string>();
    for (const category of categoriesQuery.data ?? []) {
      map.set(category.id, category.name);
    }
    return map;
  }, [categoriesQuery.data]);

  async function refresh() {
    await Promise.all([
      client.invalidateQueries({ queryKey: queryKeys.adminBillingPlans() }),
      client.invalidateQueries({ queryKey: queryKeys.myBillingEntitlements }),
      client.invalidateQueries({ queryKey: ['billing', 'plans'] }),
    ]);
  }

  function resetForm() {
    setForm(blankForm());
    setEditingId(null);
  }

  function editPlan(plan: BillingPlan) {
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
      const duration = Number(form.duration_days);
      if (!Number.isInteger(duration) || duration < 1) {
        throw new Error('Duration days must be a whole number >= 1');
      }
      const requires = form.requires_version.trim()
        ? Number(form.requires_version.trim())
        : null;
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
      await refresh();
      resetForm();
      toast(editingId ? 'Plan updated' : 'Plan created');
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
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  async function buyPlan(plan: BillingPlan) {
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
              toast(result.message || 'Payment verified');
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

  const entitlements = entitlementsQuery.data;

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-extrabold text-navy">Billing & Plans</h1>
      <p className="mt-1 max-w-3xl text-sm leading-6 text-muted">
        Create Razorpay-backed plans that unlock SOR versions for a set number of days. Admins can
        manage plans here and test checkout; users buy eligible plans from the library later.
      </p>

      <section className="mt-6 rounded-2xl border border-line bg-white p-5">
        <h2 className="text-lg font-extrabold text-navy">
          {editingId ? 'Edit plan' : 'Create plan'}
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
            <span className="mt-1 block text-xs font-medium text-muted">
              Unique slug for the plan (API / DB id). Cannot change after create.
            </span>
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
            <span className="mt-1 block text-xs font-medium text-muted">
              Display title shown to buyers and in Razorpay checkout.
            </span>
          </label>
          <label className="md:col-span-2 text-sm font-semibold text-ink">
            Description
            <textarea
              className="mt-1 min-h-20 w-full rounded-md border border-line bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              placeholder="Optional plan details shown to buyers"
            />
            <span className="mt-1 block text-xs font-medium text-muted">
              Optional short note about what this plan unlocks.
            </span>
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
            <span className="mt-1 block text-xs font-medium text-muted">
              Which SOR category this unlocks. Pick a category, or Global for shared content.
            </span>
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
            <span className="mt-1 block text-xs font-medium text-muted">
              Data versions the buyer gets (e.g. 1, or 1, 2). Must be integers ≥ 1.
            </span>
          </label>
          <label className="text-sm font-semibold text-ink">
            Requires version (upgrade only)
            <input
              className={fieldClass}
              value={form.requires_version}
              onChange={(event) => setForm({ ...form, requires_version: event.target.value })}
              placeholder="Leave blank for base plan"
            />
            <span className="mt-1 block text-xs font-medium text-muted">
              Leave blank for a base plan. For upgrades, set e.g. 1 so only v1 owners can buy.
            </span>
          </label>
          <label className="text-sm font-semibold text-ink">
            Price (INR)
            <input
              className={fieldClass}
              type="number"
              min="0"
              step="0.01"
              value={form.price_inr}
              onChange={(event) => setForm({ ...form, price_inr: event.target.value })}
              required
            />
            <span className="mt-1 block text-xs font-medium text-muted">
              Buyer amount in rupees. Saved as paise (299 → 29900).
            </span>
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
            <span className="mt-1 block text-xs font-medium text-muted">
              How many days access lasts after a successful payment.
            </span>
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
              No plans yet. Create the first one above.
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
                  {plansQuery.data?.map((plan) => (
                    <tr key={plan.id} className="border-b border-line last:border-b-0">
                      <td className="px-4 py-3">
                        <p className="font-bold text-navy">{plan.name}</p>
                        <p className="text-xs text-muted">{plan.code}</p>
                        {plan.is_upgrade_plan ? (
                          <Badge tone="brand">Upgrade</Badge>
                        ) : (
                          <Badge>Base</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-muted">
                        {plan.project_category_id
                          ? categoryName.get(plan.project_category_id) || plan.project_category_id
                          : 'Global'}
                      </td>
                      <td className="px-4 py-3">
                        <p>Unlocks: {plan.unlocks_versions.join(', ')}</p>
                        {plan.requires_version != null ? (
                          <p className="text-xs text-muted">Requires v{plan.requires_version}</p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 font-semibold text-ink">
                        {formatInr(plan.price_paise, plan.currency)}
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
                          <button
                            type="button"
                            className="rounded-md border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-60"
                            disabled={remove.isPending}
                            onClick={() => {
                              const confirmed = window.confirm(
                                `Delete plan "${plan.name}"? Plans with payment or entitlement history cannot be deleted; deactivate them instead.`,
                              );
                              if (confirmed) remove.mutate(plan.id);
                            }}
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            className="rounded-md bg-navy px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-navy/90 disabled:opacity-60"
                            disabled={payingPlanId === plan.id || !plan.is_active}
                            onClick={() => void buyPlan(plan)}
                          >
                            {payingPlanId === plan.id ? 'Opening…' : 'Test pay'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </QueryState>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-extrabold text-navy">My entitlements</h2>
        <p className="mt-1 text-sm text-muted">
          Access summary for the signed-in admin account after payments or webhook grants.
        </p>
        <QueryState
          isLoading={entitlementsQuery.isLoading}
          isError={entitlementsQuery.isError}
          error={entitlementsQuery.error}
          onRetry={() => void entitlementsQuery.refetch()}
        >
          {entitlements ? (
            <div className="mt-4 space-y-4">
              <div className="rounded-2xl border border-line bg-white p-4">
                <p className="text-sm text-muted">
                  Role: <span className="font-semibold text-ink">{entitlements.role}</span>
                  {entitlements.has_full_admin_access ? (
                    <span className="ml-2 font-semibold text-emerald-700">
                      · Full admin access
                    </span>
                  ) : null}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {Object.keys(entitlements.active_versions_by_category).length === 0 ? (
                    <p className="text-sm text-muted">No category version unlocks yet.</p>
                  ) : (
                    Object.entries(entitlements.active_versions_by_category).map(
                      ([categoryId, versions]) => (
                        <span
                          key={categoryId}
                          className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-ink"
                        >
                          {categoryName.get(categoryId) || categoryId}: v
                          {versions.join(', v')}
                        </span>
                      ),
                    )
                  )}
                </div>
              </div>

              {(entitlements.entitlements?.length ?? 0) === 0 ? (
                <p className="rounded-2xl border border-dashed border-line bg-white px-4 py-8 text-sm text-muted">
                  No entitlements on this account yet.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-line bg-white">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="border-b border-line bg-slate-50/80 text-left text-[11px] font-bold uppercase tracking-[0.12em] text-muted">
                        <th className="px-4 py-3">Plan / versions</th>
                        <th className="px-4 py-3">Window</th>
                        <th className="px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {entitlements.entitlements.map((item) => (
                        <tr key={item.id} className="border-b border-line last:border-b-0">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-ink">
                              Versions: {item.unlocked_versions.join(', ')}
                            </p>
                            <p className="text-xs text-muted">
                              {item.project_category_id
                                ? categoryName.get(item.project_category_id) ||
                                  item.project_category_id
                                : 'Global'}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-muted">
                            {formatDateTime(item.starts_at)} → {formatDateTime(item.expires_at)}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={cn(
                                'text-sm font-bold',
                                item.is_currently_active ? 'text-emerald-600' : 'text-muted',
                              )}
                            >
                              {item.status}
                              {item.is_currently_active ? ' · active' : ''}
                            </span>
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
    </div>
  );
}
