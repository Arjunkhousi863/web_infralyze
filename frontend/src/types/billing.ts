export type BillingPlan = {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  project_category_id?: string | null;
  unlocks_versions: number[];
  requires_version?: number | null;
  price_paise: number;
  price_inr: number;
  currency: string;
  duration_days: number;
  is_active: boolean;
  is_upgrade_plan: boolean;
  user_eligible?: boolean | null;
  already_owned?: boolean | null;
  created_at?: string | null;
};

export type BillingPlanCreate = {
  code: string;
  name: string;
  description?: string | null;
  project_category_id?: string | null;
  unlocks_versions: number[];
  requires_version?: number | null;
  price_paise: number;
  currency?: string;
  duration_days: number;
  is_active?: boolean;
};

export type BillingPlanUpdate = {
  name?: string | null;
  description?: string | null;
  unlocks_versions?: number[] | null;
  requires_version?: number | null;
  price_paise?: number | null;
  duration_days?: number | null;
  is_active?: boolean | null;
};

export type BillingPlanDeleteResponse = {
  message: string;
  id: string;
};

export type CreateOrderRequest = {
  plan_id: string;
};

export type CreateOrderResponse = {
  payment_id: string;
  razorpay_order_id: string;
  razorpay_key_id: string;
  amount_paise: number;
  currency: string;
  plan_id: string;
  plan_name: string;
  duration_days: number;
};

export type VerifyPaymentRequest = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

export type BillingEntitlement = {
  id: string;
  user_id: string;
  plan_id: string;
  payment_id?: string | null;
  project_category_id?: string | null;
  unlocked_versions: number[];
  starts_at: string;
  expires_at: string;
  status: string;
  is_currently_active: boolean;
};

export type VerifyPaymentResponse = {
  message: string;
  payment_id: string;
  razorpay_payment_id: string;
  entitlement: BillingEntitlement;
};

export type UserAccessSummary = {
  user_id: string;
  role: string;
  has_full_admin_access: boolean;
  active_versions_by_category: Record<string, number[]>;
  entitlements: BillingEntitlement[];
};
