export type BillField =
  | "provider"
  | "billing_period_start"
  | "billing_period_end"
  | "kwh"
  | "amount_due_php"
  | "due_date"
  | "billing_days";

/** Whether a bill's day count was printed on it or counted from its dates */
export type DayCountSource = "printed" | "date_range_inclusive";

export type BillSource = "scanned" | "manual";

/** What the AI read from an uploaded bill, before the household reviews it */
export interface BillExtraction {
  provider: string | null;
  billing_period_start: string | null;
  billing_period_end: string | null;
  kwh: number | null;
  amount_due_php: number | null;
  due_date: string | null;
  /** "No of Days" printed on the bill, when the AI found it */
  billing_days?: number | null;
  /** Things to double-check, e.g. a due date before the period ends */
  review_warnings?: string[];
  missing_fields: BillField[];
  unclear_fields: BillField[];
  provider_from_profile: boolean;
}

export interface BillInput {
  provider: string;
  billing_period_start: string;
  billing_period_end: string;
  kwh: number;
  amount_due_php: number;
  due_date: string;
  /** Reviewed printed day count; null means count the dates */
  billing_days?: number | null;
  source: BillSource;
  edited_fields: BillField[];
  replace_existing?: boolean;
  /** Sent with a confirmed replacement so a stale one is refused (409) */
  expected_bill_id?: string;
  expected_updated_at?: string;
}

export interface BillComparison {
  previous_month: string;
  kwh_change: number;
  kwh_change_percent: number | null;
  amount_change_php: number;
  amount_change_percent: number | null;
}

export interface Bill {
  id: string;
  provider: string;
  billing_period_start: string;
  billing_period_end: string;
  billing_month: string;
  kwh: number;
  amount_due_php: number;
  due_date: string;
  billing_days?: number | null;
  /** Days the bill covers: printed count, or the inclusive date count */
  period_days?: number;
  period_days_source?: DayCountSource;
  /** The bill is saved but the dashboard's copy hasn't caught up yet */
  history_sync_pending?: boolean;
  effective_rate_php_kwh: number | null;
  source: BillSource;
  edited_fields: BillField[];
  comparison: BillComparison | null;
  created_at: string;
  updated_at: string;
}

/** The 409 body when a bill for the same month already exists */
export interface DuplicateBillDetail {
  message: string;
  existing_bill_id: string;
  existing_updated_at?: string;
}
