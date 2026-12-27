import { authHttp } from '@/lib/http';
import axios from 'axios';
import {
  normalizeBillingPlan,
  normalizePlanAccess,
  normalizePlanAccessCatalog,
  normalizePlanAccessOptions,
  normalizeViewerAccess,
} from '@/lib/plan-access';
import { chapterItemsService } from '@/services/chapter-items.service';
import { chaptersService } from '@/services/chapters.service';
import { circularsService } from '@/services/circulars.service';
import { labsService } from '@/services/labs.service';
import { projectCategoriesService } from '@/services/project-categories.service';
import { testsService } from '@/services/tests.service';
import type {
  AdminBillingSummary,
  AdminEntitlement,
  AdminEntitlementListParams,
  AdminPayment,
  AdminPaymentListParams,
  AdminUserBilling,
  BillingPlan,
  BillingPlanCreate,
  BillingPlanDeleteResponse,
  BillingPlanUpdate,
  CheckoutConfig,
  CreateOrderRequest,
  CreateOrderResponse,
  PaymentFailedRequest,
  PaymentFailedResponse,
  PlanAccessCatalog,
  PlanAccessOption,
  PlanAccessOptions,
  PlanAccessResponse,
  PlanAccessRuleInput,
  UserAccessSummary,
  UserPayment,
  VerifyPaymentRequest,
  VerifyPaymentResponse,
} from '@/types/billing';
import { PLAN_ACCESS_SECTIONS } from '@/types/billing';

function asArray<T>(data: T[] | T | null | undefined): T[] {
  if (Array.isArray(data)) return data;
  return data ? [data] : [];
}

function missing(error: unknown): boolean {
  const status = axios.isAxiosError(error) ? error.response?.status : undefined;
  return status === 404 || status === 405;
}

function unauthorized(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 401;
}

function plansFrom(data: BillingPlan[] | BillingPlan | null | undefined): BillingPlan[] {
  return asArray(data).map((plan) => normalizeBillingPlan(plan));
}

async function fallbackAccessOptions(): Promise<PlanAccessOptions> {
  const [categories, chapters, items, circulars, tests, labs, criteria] = await Promise.all([
    projectCategoriesService.listAdmin(),
    chaptersService.list(true),
    chapterItemsService.list(true),
    circularsService.list(true),
    testsService.listTests(true),
    labsService.listAdmin(),
    testsService.listCriteria(true),
  ]);
  const chapterLabels = new Map(
    chapters.map((chapter) => [
      chapter.id,
      `${chapter.chapter_number} ${chapter.title}`.trim(),
    ]),
  );
  const chapterOptions: PlanAccessOption[] = chapters.map((chapter) => ({
    id: chapter.id,
    label: chapterLabels.get(chapter.id) || chapter.id,
    resource_type: 'chapter',
    parent_id: chapter.project_category_id,
    parent_label: chapter.project_category_name || null,
  }));
  const itemOptions: PlanAccessOption[] = items.map((item) => ({
    id: item.id,
    label: `${item.item_number} ${item.title}`.trim(),
    resource_type: 'chapter_item',
    parent_id: item.chapter_id,
    parent_label: item.chapter_title || chapterLabels.get(item.chapter_id) || null,
  }));
  return normalizePlanAccessOptions({
    sections: [...PLAN_ACCESS_SECTIONS],
    options: {
      sors: [
        ...categories.map((category) => ({
          id: category.id,
          label: category.name,
          resource_type: 'project_category',
        })),
        ...chapterOptions,
        ...itemOptions,
      ],
      chapters: chapterOptions,
      chapter_items: itemOptions,
      circulars: circulars.map((item) => ({
        id: item.id,
        label: item.title,
        resource_type: 'circular',
      })),
      tests: tests.map((item) => ({
        id: item.id,
        label: item.name,
        resource_type: 'test',
      })),
      labs: labs.map((item) => ({
        id: item.id,
        label: item.name,
        resource_type: 'lab',
      })),
      acceptance_criteria: criteria.map((item) => ({
        id: item.id,
        label: item.name,
        resource_type: 'acceptance_criteria',
      })),
    },
  });
}

async function getFirst<T>(paths: string[]): Promise<T> {
  let lastError: unknown;
  for (const path of paths) {
    try {
      const { data } = await authHttp.get<T>(path);
      return data;
    } catch (error) {
      lastError = error;
      if (!missing(error)) throw error;
    }
  }
  throw lastError;
}

export const billingService = {
  async adminSummary(): Promise<AdminBillingSummary> {
    const { data } = await authHttp.get<AdminBillingSummary>('/api/v1/billing/admin/summary');
    return data;
  },

  async adminListPlans(): Promise<BillingPlan[]> {
    const { data } = await authHttp.get<BillingPlan[]>('/api/v1/billing/admin/plans');
    return plansFrom(data);
  },

  async adminGetPlan(planId: string): Promise<BillingPlan> {
    try {
      const { data } = await authHttp.get<BillingPlan>(`/api/v1/billing/admin/plans/${planId}`);
      const plan = normalizeBillingPlan(data);
      if (Array.isArray(plan.access_rules)) return plan;
      const access = await billingService.adminPlanAccess(planId);
      return { ...plan, access_rules: access.rules };
    } catch (error) {
      if (!missing(error)) throw error;
      const plans = await billingService.adminListPlans();
      const plan = plans.find((row) => row.id === planId);
      if (!plan) throw error;
      if (Array.isArray(plan.access_rules)) return plan;
      const access = await billingService.adminPlanAccess(planId);
      return { ...plan, access_rules: access.rules };
    }
  },

  async adminCreatePlan(input: BillingPlanCreate): Promise<BillingPlan> {
    const body: BillingPlanCreate = {
      code: input.code,
      name: input.name,
      description: input.description,
      requires_version: input.requires_version,
      price_paise: input.price_paise,
      currency: input.currency,
      duration_days: input.duration_days,
      is_active: input.is_active,
    };
    if (input.unlocks_versions?.length) body.unlocks_versions = input.unlocks_versions;
    if (input.access_rules) {
      body.access_rules = input.access_rules.map((rule) =>
        rule.scope === 'section'
          ? ({ section: rule.section, scope: 'section' } as typeof rule)
          : { section: rule.section, scope: 'partial', resource_ids: rule.resource_ids },
      );
    }
    const { data } = await authHttp.post<BillingPlan>('/api/v1/billing/admin/plans', body);
    return normalizeBillingPlan(data);
  },

  async adminUpdatePlan(planId: string, input: BillingPlanUpdate): Promise<BillingPlan> {
    const { data } = await authHttp.patch<BillingPlan>(
      `/api/v1/billing/admin/plans/${planId}`,
      input,
    );
    return normalizeBillingPlan(data);
  },

  async adminAccessCatalog(): Promise<PlanAccessCatalog> {
    const data = await getFirst<PlanAccessCatalog>(['/api/v1/billing/admin/access']);
    return normalizePlanAccessCatalog(data);
  },

  async adminAccessOptions(): Promise<PlanAccessOptions> {
    try {
      const { data } = await authHttp.get<PlanAccessOptions>('/api/v1/billing/admin/access/options');
      return normalizePlanAccessOptions(data);
    } catch (error) {
      if (!missing(error)) throw error;
      return fallbackAccessOptions();
    }
  },

  async adminPlanAccess(planId: string): Promise<PlanAccessResponse> {
    const { data } = await authHttp.get<PlanAccessResponse>(
      `/api/v1/billing/admin/plans/${planId}/access`,
    );
    return normalizePlanAccess(data);
  },

  async adminSavePlanAccess(
    planId: string,
    rules: PlanAccessRuleInput[],
  ): Promise<PlanAccessResponse> {
    const payload = rules.map((rule) =>
      rule.scope === 'section'
        ? { section: rule.section, scope: 'section' as const }
        : { section: rule.section, scope: 'partial' as const, resource_ids: rule.resource_ids },
    );
    const { data } = await authHttp.put<PlanAccessResponse>(
      `/api/v1/billing/admin/plans/${planId}/access`,
      { rules: payload },
    );
    return normalizePlanAccess(data);
  },

  async adminDeletePlan(planId: string): Promise<BillingPlanDeleteResponse> {
    const { data } = await authHttp.delete<BillingPlanDeleteResponse>(
      `/api/v1/billing/admin/plans/${planId}`,
    );
    return data;
  },

  async adminListPayments(params: AdminPaymentListParams = {}): Promise<AdminPayment[]> {
    const { data } = await authHttp.get<AdminPayment[]>('/api/v1/billing/admin/payments', {
      params: {
        status: params.status || undefined,
        user_id: params.user_id || undefined,
        plan_id: params.plan_id || undefined,
        limit: params.limit ?? 200,
        offset: params.offset ?? 0,
      },
    });
    return asArray(data);
  },

  async adminGetPayment(paymentId: string): Promise<AdminPayment> {
    const { data } = await authHttp.get<AdminPayment>(
      `/api/v1/billing/admin/payments/${paymentId}`,
    );
    return data;
  },

  async adminListEntitlements(
    params: AdminEntitlementListParams = {},
  ): Promise<AdminEntitlement[]> {
    const { data } = await authHttp.get<AdminEntitlement[]>('/api/v1/billing/admin/entitlements', {
      params: {
        user_id: params.user_id || undefined,
        plan_id: params.plan_id || undefined,
        status: params.status || undefined,
        active_only: params.active_only || undefined,
        limit: params.limit ?? 200,
        offset: params.offset ?? 0,
      },
    });
    return asArray(data);
  },

  async adminUserBilling(userId: string): Promise<AdminUserBilling> {
    const { data } = await authHttp.get<AdminUserBilling>(
      `/api/v1/billing/admin/users/${userId}`,
    );
    return data;
  },

  async listPlans(): Promise<BillingPlan[]> {
    try {
      const { data } = await authHttp.get<BillingPlan[]>('/api/v1/billing/plans');
      return plansFrom(data);
    } catch (error) {
      if (!missing(error) && !unauthorized(error)) throw error;
      const { data } = await authHttp.get<BillingPlan[]>('/api/v1/user/billing/plans');
      return plansFrom(data);
    }
  },

  async checkoutConfig(): Promise<CheckoutConfig> {
    const { data } = await authHttp.get<CheckoutConfig>('/api/v1/user/billing/checkout-config');
    return data;
  },

  async createOrder(input: CreateOrderRequest): Promise<CreateOrderResponse> {
    const { data } = await authHttp.post<CreateOrderResponse>(
      '/api/v1/user/billing/payments/create-order',
      input,
    );
    return data;
  },

  async verifyPayment(input: VerifyPaymentRequest): Promise<VerifyPaymentResponse> {
    const { data } = await authHttp.post<VerifyPaymentResponse>(
      '/api/v1/user/billing/payments/verify',
      input,
    );
    return data;
  },

  async markPaymentFailed(input: PaymentFailedRequest): Promise<PaymentFailedResponse> {
    const { data } = await authHttp.post<PaymentFailedResponse>(
      '/api/v1/user/billing/payments/failed',
      input,
    );
    return data;
  },

  async myEntitlements(): Promise<UserAccessSummary> {
    const { data } = await authHttp.get<UserAccessSummary>('/api/v1/user/billing/me/entitlements');
    return data;
  },

  async guestAccess(): Promise<UserAccessSummary> {
    const data = await getFirst<UserAccessSummary>([
      '/api/v1/billing/guest/access',
      '/api/v1/user/billing/guest/access',
    ]);
    return normalizeViewerAccess(data);
  },

  async myAccess(): Promise<UserAccessSummary> {
    const data = await getFirst<UserAccessSummary>([
      '/api/v1/billing/me/access',
      '/api/v1/user/billing/me/access',
    ]);
    return normalizeViewerAccess(data);
  },

  async planAccessCatalog(): Promise<PlanAccessCatalog> {
    const data = await getFirst<PlanAccessCatalog>([
      '/api/v1/billing/access',
      '/api/v1/user/billing/access',
    ]);
    return normalizePlanAccessCatalog(data);
  },

  async myPayments(): Promise<UserPayment[]> {
    const { data } = await authHttp.get<UserPayment[]>('/api/v1/user/billing/me/payments');
    return asArray(data);
  },
};
