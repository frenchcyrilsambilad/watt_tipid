import {
  HouseholdAnalysisStatusResponse,
  RateSource,
  RecommendationBasis,
  ReviewReason,
  SavingTipResponse,
} from "../types/types";
import { calculateTipBreakdown } from "./saving_tips.utils";

export const RATE_SOURCE_LABELS: Record<RateSource, string> = {
  household_settings: "from your Settings",
  default: "standard rate (you haven't set one in Settings)",
};

/** Wording agreed in the backend handoff (docs/bill-aware-saving-tips.md) */
export const REVIEW_REASON_TEXT: Record<ReviewReason, string> = {
  bill_changed: "Your latest bill changed. Get fresh tips when available.",
  rate_changed: "Your electricity rate changed. These estimates need review.",
  appliances_changed: "Your appliance details changed. These estimates need review.",
  legacy_context_unknown:
    "These tips were made before calculation details were saved. Get fresh tips.",
  calculation_basis_unknown: "We can't check how these tips were worked out.",
  overlapping_recommendation:
    "This is an alternative to an action already counted. Its savings are left out.",
};

export const REVIEW_REASON_SHORT: Record<ReviewReason, string> = {
  bill_changed: "bill changed",
  rate_changed: "rate changed",
  appliances_changed: "appliances changed",
  legacy_context_unknown: "older tip",
  calculation_basis_unknown: "details unknown",
  overlapping_recommendation: "alternative",
};

export const STALE_TEXT = "An appliance a tip was about has been removed.";
export const GENERIC_REVIEW_TEXT = "Some tips need review.";

const isKnown = (code: string): code is ReviewReason => code in REVIEW_REASON_TEXT;
export const reasonText = (code: string) => (isKnown(code) ? REVIEW_REASON_TEXT[code] : GENERIC_REVIEW_TEXT);
export const reasonShort = (code: string) => (isKnown(code) ? REVIEW_REASON_SHORT[code] : "needs review");

export interface TipsBasisView {
  basis: RecommendationBasis | null;
  /** Rate shown for older tips with no saved basis (worked back from a tip) */
  fallbackRate: number | null;
  generatedAt: string | null;
}

/** The saved basis of the current tips (never the live settings) */
export function getTipsBasis(tips: SavingTipResponse[]): TipsBasisView {
  const current = tips.filter((t) => t.status === "active" || t.status === "completed");
  const pool = current.length > 0 ? current : tips;
  // Only the tips' own saved basis: the status/summary basis can describe
  // today's inputs, which older tips were not made from
  const basis = pool.find((t) => t.basis)?.basis ?? null;
  const calculated = pool.find(
    (t) => t.tip_type === "CALCULATED" && (t.estimated_monthly_savings ?? 0) > 0,
  );
  const fallbackRate = calculated ? Number(calculateTipBreakdown(calculated).impliedRate) : null;
  const generatedAt = pool.map((t) => t.generated_at).sort().at(-1) ?? null;
  return { basis, fallbackRate, generatedAt };
}

/**
 * Reasons the household's advice needs regenerating. Overlapping alternatives
 * are explained on their own cards and don't call for new tips.
 */
export function getReviewReasons(
  status: HouseholdAnalysisStatusResponse | undefined,
  tips: SavingTipResponse[],
): string[] {
  const codes = new Set<string>(status?.outdated_reasons ?? []);
  tips
    .filter((t) => t.status === "outdated")
    .forEach((t) => (t.review_reasons ?? []).forEach((r) => codes.add(r)));
  codes.delete("overlapping_recommendation");
  const texts = [...codes].map(reasonText);
  if (tips.some((t) => t.status === "stale")) texts.push(STALE_TEXT);
  const outdatedWithoutCode = tips.some(
    (t) => t.status === "outdated" && (t.review_reasons ?? []).length === 0,
  );
  if (texts.length === 0 && (status?.is_household_outdated || outdatedWithoutCode))
    texts.push(GENERIC_REVIEW_TEXT);
  return [...new Set(texts)];
}

/** True when a tip is only out because it overlaps one already counted */
export const isOverlapOnly = (tip: SavingTipResponse) =>
  tip.status === "outdated" &&
  (tip.review_reasons ?? []).length > 0 &&
  (tip.review_reasons ?? []).every((r) => r === "overlapping_recommendation");
