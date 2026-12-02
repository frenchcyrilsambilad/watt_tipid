// Plans, demo receipts and PayMongo checkout. Money is integer PHP centavos (12345 = ₱123.45).

export type PlanFeature =
  | "estimates"
  | "bill_scanning"
  | "saved_chats"
  | "savings_tips"
  | "savings_reports"
  | "printable_guide"
  | "replacement_comparison"
  | "challenge";

export interface DemoPlan {
  code: string;
  name: string;
  description: string;
  monthly_price_centavos: number;
  appliance_limit: number | null;
  included_features: PlanFeature[];
  is_published: boolean;
  version: number;
  /** False once PayMongo checkout sells the plan */
  demo_only: boolean;
  access_enforced: boolean;
}

export interface PlanSnapshot {
  code: string;
  name: string;
  version: number;
  monthly_price_centavos: number;
  appliance_limit: number | null;
  included_features: PlanFeature[];
}

export type SubscriptionStatus = "free" | "active" | "cancelled" | "expired";

export interface SubscriptionState {
  version: number;
  status: SubscriptionStatus;
  current_plan: PlanSnapshot;
  subscription_id: string | null;
  period_start: string | null;
  period_end: string | null;
  demo_only: boolean;
  real_payments_enabled: boolean;
  /** "demo" uses the simulated buttons; "test" and "live" sell one month through PayMongo */
  payment_mode?: PaymentMode;
  /** Test mode runs on WattTipid's PayMongo checkout simulator */
  payment_simulator?: boolean;
  access_enforced: boolean;
  message: string;
}

export type PaymentMode = "demo" | "test" | "live";

export type CheckoutStatus = "pending" | "succeeded" | "failed" | "cancelled";

export interface CheckoutSession {
  id: string;
  plan: PlanSnapshot;
  mode: Exclude<PaymentMode, "demo">;
  status: CheckoutStatus;
  amount_centavos: number;
  currency: "PHP";
  /** PayMongo's hosted page; absent once the checkout closes or before setup finishes */
  checkout_url: string | null;
  paid_at: string | null;
  period_end: string | null;
}

export interface CheckoutInput {
  plan_code: string;
  expected_plan_version: number;
  /** Generated once per Buy action and reused for its retries */
  request_id: string;
}

export interface DemoEvent {
  request_id: string;
  kind: "activation" | "cancellation";
  subscription_id: string;
  plan: PlanSnapshot;
  amount_centavos: number;
  created_at: string;
  period_start: string;
  period_end: string;
  demo_only: true;
}

export interface DemoReceipt {
  event: DemoEvent;
  state: SubscriptionState;
  replayed: boolean;
  demo_only: true;
}

export interface DemoHistory {
  events: DemoEvent[];
  total: number;
  offset: number;
  limit: number;
  demo_only: true;
}

export interface DemoActivationInput {
  request_id: string;
  expected_version: number;
  plan_code: string;
  expected_plan_version: number;
  acknowledge_demo: true;
}

export interface DemoCancelInput {
  request_id: string;
  expected_version: number;
  acknowledge_demo: true;
}

export interface PlanFields {
  name: string;
  description: string;
  monthly_price_centavos: number;
  appliance_limit: number | null;
  included_features: PlanFeature[];
  is_published: boolean;
}

export interface PlanCreateInput extends PlanFields {
  code: string;
}

export interface PlanUpdateInput extends PlanFields {
  expected_version: number;
}
