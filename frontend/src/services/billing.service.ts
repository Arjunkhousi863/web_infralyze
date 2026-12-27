import { authHttp } from '@/lib/http';
import axios from 'axios';
import {
  normalizePlanAccess,
  normalizePlanAccessCatalog,
  normalizeViewerAccess,
} from '@/lib/plan-access';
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
  PlanAccessResponse,
  PlanAccessRuleInput,
  UserAccessSummary,
  UserPayment,
  VerifyPaymentRequest,
  VerifyPaymentResponse,
} from '@/types/billing';

function asArray<T>(data: T[] | T | null | undefined): T[] {
  if (Array.isArray(data)) return data;
  return data ? [data] : [];
}

function missing(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 404;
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

  async adminListPlans(projectCategoryId?: string | null): Promise<BillingPlan[]> {
    const { data } = await authHttp.get<BillingPlan[]>('/api/v1/billing/admin/plans', {
      params: {
        project_category_id: projectCategoryId || undefined,
      },
    });
    return asArray(data);
  },

  async adminCreatePlan(input: BillingPlanCreate): Promise<BillingPlan> {
    const { data } = await authHttp.post<BillingPlan>('/api/v1/billing/admin/plans', input);
    return data;
  },

  async adminUpdatePlan(planId: string, input: BillingPlanUpdate): Promise<BillingPlan> {
    const { data } = await authHttp.patch<BillingPlan>(
      `/api/v1/billing/admin/plans/${planId}`,
      input,
    );
    return data;
  },

  async adminAccessCatalog(): Promise<PlanAccessCatalog> {
    const data = await getFirst<PlanAccessCatalog>(['/api/v1/billing/admin/access']);
    return normalizePlanAccessCatalog(data);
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
    const { data } = await authHttp.put<PlanAccessResponse>(
      `/api/v1/billing/admin/plans/${planId}/access`,
      { rules },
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

  async listPlans(projectCategoryId?: string | null): Promise<BillingPlan[]> {
    const { data } = await authHttp.get<BillingPlan[]>('/api/v1/user/billing/plans', {
      params: {
        project_category_id: projectCategoryId || undefined,
      },
    });
    return asArray(data);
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
