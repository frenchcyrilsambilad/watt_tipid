/** Which energy-label comparison an appliance can get, matching the backend's name patterns */
export type CapacityKind = "ac" | "fridge";
export type CurrentCapacity = "ac_1hp" | "fridge_210l";

const AC_PATTERN = /\b(?:air\s*con(?:ditioner)?|a\/c|ac)\b/i;
const FRIDGE_PATTERN = /\b(?:refrigerator|fridge|ref)\b/i;
/** Suggestions without extra inputs */
const DIRECT_PATTERN = /\b(?:tv|television|bulb|lightbulb)\b/i;

export const capacityKindFor = (name: string): CapacityKind | null =>
  AC_PATTERN.test(name) ? "ac" : FRIDGE_PATTERN.test(name) ? "fridge" : null;

export const hasSuggestions = (name: string) => DIRECT_PATTERN.test(name) || capacityKindFor(name) !== null;

/** The one size each suggestion is comparable with; anything else uses the manual comparison */
export const CAPACITY_CHOICES: Record<CapacityKind, { value: CurrentCapacity; label: string; other: string }> = {
  ac: { value: "ac_1hp", label: "1.0 HP", other: "Another capacity" },
  fridge: { value: "fridge_210l", label: "Frost-free, about 210 L", other: "Another size or type" },
};

export interface RecommendationInputs {
  capacity: CurrentCapacity;
  /** Per unit, over 30 days at the saved hours */
  currentMonthlyKwh: number;
  /** Total for all replacement units */
  purchaseCostPhp: number | null;
}

/** Query parameters for GET /energy/appliances/{id}/replacement-recommendations */
export const recommendationParams = (inputs: RecommendationInputs | null) =>
  inputs
    ? {
      current_capacity: inputs.capacity,
      current_monthly_kwh: inputs.currentMonthlyKwh,
      ...(inputs.purchaseCostPhp != null ? { purchase_cost_php: inputs.purchaseCostPhp } : {}),
    }
    : undefined;

/** Only https links without credentials are opened */
export const safeHttpsUrl = (value: string | null | undefined): string | null => {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname && !url.username && !url.password ? url.toString() : null;
  } catch {
    return null;
  }
};

/**
 * Shopee search for a suggested model, used as a labelled referral preview until an affiliate
 * link exists. "Panasonic 1.0 HP ... (CS-U9CKQ / CU-U9CKQ)" searches "Panasonic CS-U9CKQ".
 */
export const shopeeSearchUrl = (replacementName: string): string => {
  const code = replacementName.match(/\(([^)/]+)/)?.[1]?.trim();
  const brand = replacementName.trim().split(/\s+/)[0] ?? "";
  const keyword = code && !/^\d+$/.test(code)
    ? `${brand} ${code}`
    : replacementName.replace(/\s*\([^)]*\)\s*/g, " ").trim();
  return `https://shopee.ph/search?keyword=${encodeURIComponent(keyword)}`;
};

export const peso = (n: number) => n.toLocaleString("en-PH", { style: "currency", currency: "PHP" });
export const kwh = (n: number) => `${n.toLocaleString("en-PH", { maximumFractionDigits: 1 })} kWh`;

/** Payback wording: only when a price was entered, never invented */
export function paybackText(item: {
  simple_payback_months: number | null;
  purchase_cost_php: number | null;
  monthly_savings_php: number;
}): string | null {
  if (item.purchase_cost_php == null) return null;
  if (item.simple_payback_months == null) {
    return `Payback can't be estimated: the ${peso(item.purchase_cost_php)} price isn't recovered by these savings.`;
  }
  const months = item.simple_payback_months;
  const years = months >= 24 ? ` (about ${(months / 12).toLocaleString("en-PH", { maximumFractionDigits: 1 })} years)` : "";
  return `About ${months.toLocaleString("en-PH", { maximumFractionDigits: 1 })} months${years} to recover ${peso(item.purchase_cost_php)} from the savings.`;
}

/** Remembers a household's last comparison inputs per appliance, in this browser only */
export const loadSaved = <T,>(key: string): T | null => {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
};

export const saveSaved = (key: string, value: unknown) => {
  if (typeof window === "undefined") return;
  try {
    if (value == null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* Private mode or full storage: the comparison still works, it just isn't remembered */
  }
};

/** Size unit people use for each kind in the Philippines */
export const SIZE_UNIT: Record<CapacityKind, string> = { fridge: "cu ft", ac: "HP" };

/**
 * Average operating watts from an energy-label figure: kWh per 30 days at the saved daily hours.
 * A refrigerator plugged in day and night: 23.7 kWh -> 23.7 × 1000 ÷ (30 × 24) ≈ 32.9 W.
 * `share` is the saved appliance's running share × days-per-week factor (1 = full power every day).
 * The comparison applies that share to both models, so a label figure (which already
 * includes cycling) is divided by it here to avoid counting cycling twice.
 */
export const wattsFromMonthlyKwh = (monthlyKwh: number, hoursPerDay: number, share = 1): number | null =>
  monthlyKwh > 0 && hoursPerDay > 0 && share > 0
    ? Math.round(((monthlyKwh * 1000) / (30 * hoursPerDay * Math.min(1, share))) * 10) / 10
    : null;

/** True when two sizes differ by more than 15% of the larger one */
export const sizesDiffer = (a: number, b: number): boolean =>
  a > 0 && b > 0 && Math.abs(a - b) / Math.max(a, b) > 0.15;
