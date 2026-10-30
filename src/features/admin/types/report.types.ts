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
