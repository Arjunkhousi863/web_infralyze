import { authHttp } from '@/lib/http';
import type {
  BillingPlan,
  BillingPlanCreate,
  BillingPlanDeleteResponse,
  BillingPlanUpdate,
  CreateOrderRequest,
  CreateOrderResponse,
  UserAccessSummary,
  VerifyPaymentRequest,
  VerifyPaymentResponse,
} from '@/types/billing';

export const billingService = {
  async adminListPlans(projectCategoryId?: string | null): Promise<BillingPlan[]> {
    const { data } = await authHttp.get<BillingPlan[]>('/api/v1/billing/admin/plans', {
      params: {
        project_category_id: projectCategoryId || undefined,
      },
    });
    return Array.isArray(data) ? data : [];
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

  async listPlans(projectCategoryId?: string | null): Promise<BillingPlan[]> {
    const { data } = await authHttp.get<BillingPlan[]>('/api/v1/user/billing/plans', {
      params: {
        project_category_id: projectCategoryId || undefined,
      },
    });
    return Array.isArray(data) ? data : [];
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

  async myEntitlements(): Promise<UserAccessSummary> {
    const { data } = await authHttp.get<UserAccessSummary>('/api/v1/user/billing/me/entitlements');
    return data;
  },
};
