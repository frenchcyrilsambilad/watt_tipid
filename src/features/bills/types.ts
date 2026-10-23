export type BillField =
  | "provider"
  | "billing_period_start"
  | "billing_period_end"
  | "kwh"
  | "amount_due_php"
  | "due_date";

export type BillSource = "scanned" | "manual";

/** What the AI read from an uploaded bill, before the household reviews it */
export interface BillExtraction {
  provider: string | null;
  billing_period_start: string | null;
  billing_period_end: string | null;
  kwh: number | null;
  amount_due_php: number | null;
  due_date: string | null;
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
  source: BillSource;
  edited_fields: BillField[];
  replace_existing?: boolean;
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
}
