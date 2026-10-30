export type ChallengeStatus = "active" | "completed" | "cancelled";
export type ChallengePhase = "in_progress" | "awaiting_bill" | "completed" | "cancelled";

/** A bill frozen into the challenge when it started or finished */
export interface ChallengeBillSnapshot {
  id: string;
  provider: string;
  period_start: string;
  period_end: string;
  days: number;
  day_count_source?: "printed" | "date_range_inclusive";
  kwh: number;
  amount_due_php: number;
  kwh_per_day: number;
  effective_rate_php_kwh: number;
}

/** Positive savings mean a reduction; negative mean an increase */
export interface ChallengeResult {
  kwh_saved: number;
  amount_saved_php: number;
  daily_kwh_saved: number;
  daily_reduction_percent: number;
  normalized_30_day_kwh_saved: number;
  normalized_30_day_amount_saved_php: number;
  usage_effect_php: number;
  rate_and_other_charges_effect_php: number;
  goal_achieved: boolean;
  explanation: string;
}

export interface Challenge {
  id: string;
  request_id: string;
  status: ChallengeStatus;
  phase: ChallengePhase;
  started_at: string;
  ends_at: string;
  finished_at: string | null;
  days_elapsed: number;
  days_remaining: number;
  goal_reduction_percent: number;
  target_daily_kwh: number;
  baseline: ChallengeBillSnapshot;
  follow_up: ChallengeBillSnapshot | null;
  result: ChallengeResult | null;
}

export interface ChallengeStartInput {
  baseline_bill_id: string;
  goal_reduction_percent: number;
  request_id: string;
}
