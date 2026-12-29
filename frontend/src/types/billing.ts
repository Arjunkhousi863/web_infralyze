export type BillingPlan = {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  unlocks_versions: number[];
  requires_version?: number | null;
  price_paise: number;
  price_inr: number;
  currency: string;
  duration_days: number;
  is_active: boolean;
  is_default?: boolean;
  is_upgrade_plan: boolean;
  user_eligible?: boolean | null;
  already_owned?: boolean | null;
  access_rules?: PlanAccessRule[];
  created_at?: string | null;
};

export type BillingPlanCreate = {
  code: string;
  name: string;
  description?: string | null;
  unlocks_versions?: number[];
  requires_version?: number | null;
  price_paise: number;
  currency?: string;
  duration_days: number;
  is_active?: boolean;
  access_rules?: PlanAccessRuleInput[];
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

export type CheckoutConfig = {
  razorpay_key_id: string;
  currency: string;
  min_amount_paise: number;
};

export type CreateOrderRequest = {
  plan_id: string;
};

export type CreateOrderResponse = {
  payment_id: string;
  razorpay_order_id: string;
  order_id: string;
  razorpay_key_id: string;
  amount_paise: number;
  amount: number;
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

export type PaymentFailedRequest = {
  razorpay_order_id: string;
  reason?: string | null;
};

export type PaymentFailedResponse = {
  message: string;
  payment_id: string;
  status: string;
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
  owned_plan_ids?: string[];
  unlocked_sections?: string[];
  locked_sections?: string[];
};

export const PLAN_ACCESS_SECTIONS = [
  'sors',
  'chapters',
  'chapter_items',
  'circulars',
  'tests',
  'labs',
  'acceptance_criteria',
] as const;

export type PlanAccessSection = (typeof PLAN_ACCESS_SECTIONS)[number];
export type PlanAccessScope = 'section' | 'partial';

export type PlanAccessRuleInput = {
  section: PlanAccessSection;
  scope: PlanAccessScope;
  resource_ids: string[];
};

export type PlanAccessItem = {
  resource_id: string;
  resource_type: string;
  label?: string | null;
};

export type PlanAccessRule = {
  id?: string;
  plan_id?: string;
  section: PlanAccessSection;
  scope: PlanAccessScope;
  items: PlanAccessItem[];
  resource_ids?: string[];
};

export type PlanAccessResponse = {
  plan_id: string;
  plan_code?: string | null;
  plan_name?: string | null;
  unlocks_versions?: number[];
  rules: PlanAccessRule[];
};

export type PlanAccessCatalog = {
  sections: string[];
  plans: PlanAccessResponse[];
};

export type PlanAccessOption = {
  id: string;
  label: string;
  resource_type: string;
  parent_id?: string | null;
  parent_label?: string | null;
};

export type PlanAccessOptions = {
  sections: string[];
  options: Record<string, PlanAccessOption[]>;
};

export type PlanRequiredPlan = {
  id: string;
  name: string;
  price_inr: number;
  price_paise?: number;
  code?: string | null;
};

export type ContentLock = {
  locked?: boolean;
  plans?: PlanRequiredPlan[];
};

export type PlanRequiredDetail = {
  code: 'PLAN_REQUIRED';
  message: string;
  section: string;
  resource_id?: string | null;
  login_required: boolean;
  plans: PlanRequiredPlan[];
};

export type PaymentStatus = 'created' | 'paid' | 'failed' | 'refunded' | string;

export type UserPayment = {
  id: string;
  user_id: string;
  plan_id: string;
  plan_code?: string | null;
  plan_name?: string | null;
  duration_days?: number | null;
  razorpay_order_id: string;
  razorpay_payment_id?: string | null;
  amount_paise: number;
  amount_inr: number;
  currency: string;
  status: PaymentStatus;
  failure_reason?: string | null;
  created_at: string;
  paid_at?: string | null;
  entitlement_id?: string | null;
  entitlement_status?: string | null;
  entitlement_starts_at?: string | null;
  entitlement_expires_at?: string | null;
  is_plan_active: boolean;
};

export type AdminBillingSummary = {
  total_payments: number;
  created_payments: number;
  paid_payments: number;
  failed_payments: number;
  refunded_payments: number;
  revenue_paise: number;
  revenue_inr: number;
  active_entitlements: number;
  expired_entitlements: number;
  revoked_entitlements: number;
  users_with_active_paid_plan: number;
  users_with_active_plan: number;
};

export type AdminPayment = UserPayment & {
  user_email?: string | null;
  user_name?: string | null;
  user_mobile?: string | null;
  user_role?: string | null;
};

export type AdminEntitlement = BillingEntitlement & {
  plan_code?: string | null;
  plan_name?: string | null;
  duration_days?: number | null;
  user_email?: string | null;
  user_name?: string | null;
  user_mobile?: string | null;
  user_role?: string | null;
  is_paid_plan: boolean;
};

export type AdminUserBilling = {
  user_id: string;
  user_email?: string | null;
  user_name?: string | null;
  user_mobile?: string | null;
  user_role?: string | null;
  has_active_paid_plan: boolean;
  has_active_default_plan: boolean;
  active_versions_by_category: Record<string, number[]>;
  payments: AdminPayment[];
  entitlements: AdminEntitlement[];
};

export type AdminPaymentListParams = {
  status?: string | null;
  user_id?: string | null;
  plan_id?: string | null;
  limit?: number;
  offset?: number;
};

export type AdminEntitlementListParams = {
  user_id?: string | null;
  plan_id?: string | null;
  status?: string | null;
  active_only?: boolean;
  limit?: number;
  offset?: number;
};
