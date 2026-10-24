export type FilterTab = "active" | "completed" | "review" | "all";
export type SavingTipPriority = "LOW" | "MEDIUM" | "HIGH";
export type SavingTipEffort = "LOW" | "MEDIUM" | "HIGH";
export type SavingTipType = "CALCULATED" | "REFERENCE";
export type SavingTipStatus =
  | "active"
  | "completed"
  | "outdated"
  | "stale"
  | "deleted";

export type AnalysisSessionStatus =
  | "IN_PROGRESS"
  | "COMPLETED"
  | "FAILED"
  | "OUTDATED";

/** Where a projected rate came from */
export type RateSource = "bill" | "settings" | "default";

/**
 * What a recommendation was worked out from, frozen when it was generated.
 * Sent by the backend once tips are linked to saved bills; optional until then.
 */
export interface SavingTipBasis {
  bill_id: string | null;
  bill_month: string | null;
  bill_period_start: string | null;
  bill_period_end: string | null;
  bill_kwh: number | null;
  bill_amount_php: number | null;
  rate_php_kwh: number;
  rate_source: RateSource;
  days_per_month: number;
}

/** Why advice needs updating */
export type ReviewReason =
  | "appliance_changed"
  | "appliance_deleted"
  | "bill_changed"
  | "rate_changed";

export interface SavingTipResponse {
  id: string;
  user_id: string;
  session_id: string | null;
  appliance_id: string;
  appliance_name: string;
  appliance_category: string;
  appliance_wattage_watts: number;
  appliance_daily_usage_hours: number;
  // Missing on tips made before the backend stored quantity; treat as 1.
  appliance_quantity?: number;
  appliance_monthly_kwh: number;
  title: string;
  description: string;
  priority: SavingTipPriority;
  effort_level: SavingTipEffort;
  recommended_daily_usage_reduction_hours: number | null;
  estimated_monthly_savings: number | null;
  tip_type: SavingTipType;
  source_url: string | null;
  source_name: string | null;
  status: SavingTipStatus;
  basis?: SavingTipBasis | null;
  review_reason?: ReviewReason | null;
  generated_at: string;
  created_at: string;
  updated_at: string;
}

export interface SavingTipsSummaryResponse {
  total_potential_monthly_savings: number;
  total_yearly_savings: number;
  total_tips_count: number;
  easy_wins_count: number;
  percentage_bill_reduction: number;
}

export interface SavingTipStatusUpdate {
  status: "active" | "completed" | "deleted";
}

export interface HouseholdAnalysisStatusResponse {
  session_status: AnalysisSessionStatus | null;
  is_cooldown_active: boolean;
  is_household_outdated: boolean;
  current_household_snapshot_version: string;
  analyzed_household_snapshot_version: string | null;
  next_allowed_analysis_at: string | null;
  active_appliance_count: number;
  // Bill-context fields (optional until the backend sends them)
  basis?: SavingTipBasis | null;
  review_reasons?: ReviewReason[];
  failure_message?: string | null;
}

export interface GenerateTipsResponse {
  session_id: string;
  message: string;
  status: AnalysisSessionStatus;
}
