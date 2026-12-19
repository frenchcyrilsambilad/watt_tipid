export type ApplianceAnalysisStatus =
  | "NOT_ANALYZED"
  | "EFFICIENT"
  | "HAS_RECOMMENDATIONS";

export interface ApplianceResponse {
  id: string;
  user_id: string;
  name: string;
  category: string;
  wattage_watts: number;
  daily_usage_hours: number;
  // Missing until the backend stores quantity; treat as 1.
  quantity?: number;
  // Missing on older backends; treat as 100 (full power) and 7 (every day).
  duty_cycle_percent?: number;
  days_per_week?: number;
  icon?: string;
  is_active: boolean;
  monthly_kwh: number;
  analysis_status: ApplianceAnalysisStatus;
  analysis_session_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApplianceCreate {
  name: string;
  category: string;
  wattage_watts: number;
  daily_usage_hours: number;
  quantity?: number;
  duty_cycle_percent?: number;
  days_per_week?: number;
  icon?: string;
}

export interface ApplianceUpdate {
  name?: string;
  category?: string;
  wattage_watts?: number;
  daily_usage_hours?: number;
  quantity?: number;
  duty_cycle_percent?: number;
  days_per_week?: number;
  icon?: string;
  is_active?: boolean;
}

export interface ReferenceSource {
  source_name?: string;
  source_url?: string;
  source_checked_on?: string | null;
  assumptions?: string;
}

export interface AppliancePreset extends ReferenceSource {
  id: string;
  name: string;
  category: string;
  wattage_watts: number;
  daily_usage_hours: number;
  monthly_kwh: number;
  is_active: boolean;
  updated_at: string;
}

export interface CurrentRate extends ReferenceSource {
  provider: string;
  rate_php_per_kwh: number;
  unit: string;
  effective_from: string;
  notes: string;
}

export interface CategoryShare {
  category: string;
  kwh: number;
  percentage: number;
}

export interface MonthlyTrendItem {
  month: string;
  kwh: number;
  cost: number;
  /** Set when a saved bill supplied this month */
  source_bill_id?: string | null;
  /** True while that bill still exists and owns the numbers */
  is_bill_linked?: boolean;
}

export interface EnergySummaryResponse {
  estimated_monthly_cost: number;
  total_monthly_kwh: number;
  appliance_count: number;
  // Added with appliance quantity (backend #8); optional until it ships
  appliance_unit_count?: number;
  estimation_days?: number;
  electricity_rate_php_kwh: number;
  energy_saving_score: number;
  score_status: string;
  category_shares: CategoryShare[];
  monthly_trend: MonthlyTrendItem[];
}

export interface UserSettingsResponse {
  electricity_rate_php_kwh: number;
}

export interface UserSettingsPatchRequest {
  electricity_rate_php_kwh?: number;
}
