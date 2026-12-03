export type ReportType =
  | "energy"
  | "users"
  | "appliances"
  | "savings"
  | "subscriptions"
  | "subscription_income";
export type ReportColumnKind =
  | "month"
  | "text"
  | "integer"
  | "number"
  | "currency"
  | "percent";
export type ReportValue = string | number;

export interface ReportColumn {
  key: string;
  label: string;
  kind: ReportColumnKind;
}

export interface Report {
  type: ReportType;
  title: string;
  description: string;
  from_month: string | null;
  to_month: string | null;
  location: string | null;
  generated_at: string;
  columns: ReportColumn[];
  rows: Record<string, ReportValue>[];
  totals: Record<string, ReportValue>;
}

export interface ReportTypeInfo {
  type: ReportType;
  title: string;
  description: string;
  uses_period: boolean;
}

export interface ReportOptions {
  reports: ReportTypeInfo[];
  locations: string[];
  max_months: number;
}

export interface ReportRequest {
  type: ReportType;
  fromMonth: string;
  toMonth: string;
  location: string;
}

/** Confirmed PayMongo payments per subscriber (GET /admin/reports/subscribers). Money is integer centavos. */
export type PaidPlanCode = "standard" | "premium";
export type SubscriberPaymentMode = "test" | "live";
export type SubscriberStatus = "active" | "expired" | "changed_plan" | "suspended" | "closed";

export interface SubscriberPayment {
  checkout_id: string;
  provider_payment_id: string;
  plan_code: PaidPlanCode;
  amount_centavos: number;
  paid_at: string;
  /** card, gcash or paymaya; absent for payments made before methods were recorded */
  payment_method?: string | null;
}

export interface SubscriberRow {
  user_id: string;
  subscriber_name: string;
  plan_code: PaidPlanCode;
  plan_name: string;
  status: SubscriberStatus;
  amount_paid_centavos: number;
  months_paid: number;
  /** End of the subscriber's current paid access; null when it has ended */
  access_ends_at?: string | null;
  /** Whole days of paid access left, 0 when expired */
  days_remaining?: number;
  payments: SubscriberPayment[];
}

export interface SubscriberReport {
  title: string;
  generated_at: string;
  /** Inclusive Philippine dates, YYYY-MM-DD */
  from_date: string;
  to_date: string;
  mode: SubscriberPaymentMode;
  plan: PaidPlanCode | null;
  subscriber_count: number;
  counts_by_plan: Record<PaidPlanCode, number>;
  /** Confirmed live receipts only */
  revenue_centavos: number;
  /** Confirmed test-mode amounts, never revenue */
  test_volume_centavos: number;
  rows: SubscriberRow[];
}

export interface SubscriberReportRequest {
  fromDate: string;
  toDate: string;
  /** Empty for both paid plans */
  plan: "" | PaidPlanCode;
  mode: SubscriberPaymentMode;
}
