import {
  HouseholdAnalysisStatusResponse,
  RateSource,
  ReviewReason,
  SavingTipBasis,
  SavingTipResponse,
} from "../types/types";
import { calculateTipBreakdown } from "./saving_tips.utils";

export const RATE_SOURCE_LABELS: Record<RateSource, string> = {
  bill: "from your saved bill",
  settings: "from your Settings",
  default: "standard estimate (no rate set)",
};

export const REVIEW_REASON_TEXT: Record<ReviewReason, string> = {
  appliance_changed: "You changed an appliance after these tips were made.",
  appliance_deleted: "You removed an appliance that a tip was about.",
  bill_changed: "You saved a newer bill, so the numbers can be more accurate.",
  rate_changed: "Your electricity rate changed, so the peso amounts are out of date.",
};

/** Short reason shown on a single tip that needs review */
export const REVIEW_REASON_SHORT: Record<ReviewReason, string> = {
  appliance_changed: "appliance changed",
  appliance_deleted: "appliance removed",
  bill_changed: "newer bill saved",
  rate_changed: "rate changed",
};

export interface TipsBasisView {
  basis: SavingTipBasis | null;
  /** Rate shown when the backend didn't send a basis (worked back from a tip) */
  fallbackRate: number | null;
  generatedAt: string | null;
}

/** The basis for the current set of tips: from the analysis, a tip, or worked back */
export function getTipsBasis(
  tips: SavingTipResponse[],
  status: HouseholdAnalysisStatusResponse | undefined,
): TipsBasisView {
  const current = tips.filter((t) => t.status === "active" || t.status === "completed");
  const pool = current.length > 0 ? current : tips;
  const basis = status?.basis ?? pool.find((t) => t.basis)?.basis ?? null;
  const calculated = pool.find(
    (t) => t.tip_type === "CALCULATED" && (t.estimated_monthly_savings ?? 0) > 0,
  );
  const fallbackRate = calculated ? Number(calculateTipBreakdown(calculated).impliedRate) : null;
  const generatedAt =
    pool.map((t) => t.generated_at).sort().at(-1) ?? null;
  return { basis, fallbackRate, generatedAt };
}

/** The reasons to show for out-of-date advice (backend reasons, or a sensible default) */
export function getReviewReasons(
  status: HouseholdAnalysisStatusResponse | undefined,
  tips: SavingTipResponse[],
): string[] {
  const fromStatus = status?.review_reasons ?? [];
  const fromTips = tips
    .map((t) => t.review_reason)
    .filter((r): r is ReviewReason => Boolean(r));
  const reasons = [...new Set([...fromStatus, ...fromTips])];
  if (reasons.length > 0) return reasons.map((r) => REVIEW_REASON_TEXT[r]);
  if (tips.some((t) => t.status === "stale")) reasons.push("appliance_deleted");
  if (status?.is_household_outdated || tips.some((t) => t.status === "outdated"))
    reasons.push("appliance_changed");
  return reasons.map((r) => REVIEW_REASON_TEXT[r]);
}
