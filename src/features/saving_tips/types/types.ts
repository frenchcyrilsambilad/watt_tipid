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

/** Where the rate used for every peso estimate came from */
export type RateSource = "household_settings" | "default";

/** The saved bill used as context for a batch of tips (not used to price savings) */
export interface RecommendationBillBasis {
  id: string;
  provider: string;
  billing_month: string;
  billing_period_start: string;
  billing_period_end: string;
  period_days: number;
  kwh: number;
  amount_due_php: number;
  /** Amount / kWh including all charges; shown for context only */
  effective_total_price_php_kwh: number;
  normalized_30_day_kwh: number;
  normalized_30_day_amount_php: number;
}

/** Immutable inputs a batch of tips was worked out from (backend #10) */
export interface RecommendationBasis {
  version: number;
  projection_days: number;
  electricity_rate_php_kwh: number;
  rate_source: RateSource;
  appliance_fingerprint: string;
  projected_monthly_kwh: number;
  projected_monthly_cost_php: number;
  bill: RecommendationBillBasis | null;
  is_estimate: true;
  explanation: string;
}

/** Why advice needs review; unknown future codes fall back to generic wording */
export type ReviewReason =
  | "bill_changed"
  | "rate_changed"
  | "appliances_changed"
  | "legacy_context_unknown"
  | "calculation_basis_unknown"
  | "overlapping_recommendation";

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
  basis?: RecommendationBasis | null;
  review_reasons?: string[];
  generated_at: string;
  created_at: string;
  updated_at: string;
}

export interface SavingTipsSummaryResponse {
  total_potential_monthly_savings: number;
  total_yearly_savings: number;
  total_tips_count: number;
  easy_wins_count: number;
  /** Compatibility alias of percentage_estimated_cost_reduction */
  percentage_bill_reduction: number;
  percentage_estimated_cost_reduction?: number;
  /** Valid completed calculated actions (no outdated or overlapping tips) */
  completed_estimated_monthly_savings?: number;
  combined_estimated_monthly_savings?: number;
  reduction_basis?: "appliance_projection";
  basis?: RecommendationBasis | null;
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
  /** Inputs a new analysis would use now */
  current_basis?: RecommendationBasis | null;
  /** Inputs of the last published analysis */
  analyzed_basis?: RecommendationBasis | null;
  outdated_reasons?: string[];
}

export interface GenerateTipsResponse {
  session_id: string;
  message: string;
  status: AnalysisSessionStatus;
}
