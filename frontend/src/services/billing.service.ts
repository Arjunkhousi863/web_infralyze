import { authHttp } from '@/lib/http';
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
  UserAccessSummary,
  UserPayment,
  VerifyPaymentRequest,
  VerifyPaymentResponse,
} from '@/types/billing';

function asArray<T>(data: T[] | T | null | undefined): T[] {
  if (Array.isArray(data)) return data;
  return data ? [data] : [];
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

  async myPayments(): Promise<UserPayment[]> {
    const { data } = await authHttp.get<UserPayment[]>('/api/v1/user/billing/me/payments');
    return asArray(data);
  },
};
