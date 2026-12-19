import { SavingTipResponse, FilterTab } from "../types/types";
import {
  DEFAULT_ELECTRICITY_RATE,
  DEFAULT_REDUCTION_HOURS,
} from "../constants/constants";

export interface TipBreakdown {
  wattage: number;
  quantity: number;
  currentHours: number;
  currentMonthlyKwh: number;
  reductionHours: number;
  newHours: number;
  newMonthlyKwh: number;
  monthlyKwhSaved: number;
  estimatedSavings: number;
  impliedRate: string;
}

export interface TipCounts {
  all: number;
  active: number;
  completed: number;
  review: number;
  easyToDo: number;
}

export interface SavingsProgress {
  savedMonthly: number;
  remainingMonthly: number;
  percentDone: number;
}

export function calculateTipBreakdown(tip: SavingTipResponse): TipBreakdown {
  // Wattage and hours are per unit; the saved monthly kWh already covers every unit.
  const wattage = tip.appliance_wattage_watts || 0;
  const quantity = tip.appliance_quantity || 1;
  const currentHours = tip.appliance_daily_usage_hours || 0;
  const currentMonthlyKwh =
    tip.appliance_monthly_kwh || (wattage * quantity * currentHours * 30) / 1000;
  const reductionHours = Math.min(
    Math.max(0, currentHours),
    Math.max(0, tip.recommended_daily_usage_reduction_hours ?? DEFAULT_REDUCTION_HOURS),
  );
  const newHours = Math.max(0, currentHours - reductionHours);
  // The saved monthly kWh already includes the running share and days per week;
  // apply the same share to the "what if" hours so the numbers agree.
  const plainKwh = (wattage * quantity * currentHours * 30) / 1000;
  const share = tip.appliance_monthly_kwh && plainKwh > 0 ? Math.min(1, tip.appliance_monthly_kwh / plainKwh) : 1;
  const newMonthlyKwh = ((wattage * quantity * newHours * 30) / 1000) * share;
  const monthlyKwhSaved = ((wattage * quantity * reductionHours * 30) / 1000) * share;
  const estimatedSavings = tip.estimated_monthly_savings || 0;

  const impliedRate =
    monthlyKwhSaved > 0
      ? (estimatedSavings / monthlyKwhSaved).toFixed(2)
      : DEFAULT_ELECTRICITY_RATE;

  return {
    wattage,
    quantity,
    currentHours,
    currentMonthlyKwh,
    reductionHours,
    newHours,
    newMonthlyKwh,
    monthlyKwhSaved,
    estimatedSavings,
    impliedRate,
  };
}

const needsReview = (tip: SavingTipResponse): boolean =>
  tip.status === "outdated" || tip.status === "stale";

export function computeTipCounts(tips: SavingTipResponse[]): TipCounts {
  return {
    all: tips.length,
    active: tips.filter((t) => t.status === "active").length,
    completed: tips.filter((t) => t.status === "completed").length,
    review: tips.filter(needsReview).length,
    easyToDo: tips.filter(
      (t) => t.status === "active" && t.effort_level === "LOW",
    ).length,
  };
}

// Biggest peso savings first; tips without an amount (references) go last.
export function filterTips(
  tips: SavingTipResponse[],
  activeTab: FilterTab,
): SavingTipResponse[] {
  const visible =
    activeTab === "all"
      ? tips
      : tips.filter((tip) =>
          activeTab === "review" ? needsReview(tip) : tip.status === activeTab,
        );
  return [...visible].sort(
    (a, b) =>
      (b.estimated_monthly_savings ?? -1) - (a.estimated_monthly_savings ?? -1),
  );
}

export function computeSavingsProgress(
  tips: SavingTipResponse[],
  remainingMonthly: number,
  /** Server total of valid completed actions (excludes outdated/overlapping) */
  completedFromServer?: number,
): SavingsProgress {
  const savedMonthly =
    completedFromServer ??
    tips
      .filter((t) => t.status === "completed")
      .reduce((sum, t) => sum + (t.estimated_monthly_savings ?? 0), 0);
  const total = savedMonthly + remainingMonthly;
  const current = tips.filter((tip) => tip.status === "active" || tip.status === "completed");
  const completedCount = current.filter((tip) => tip.status === "completed").length;
  return {
    savedMonthly,
    remainingMonthly,
    percentDone: total > 0
      ? Math.round((savedMonthly / total) * 100)
      : current.length > 0
        ? Math.round((completedCount / current.length) * 100)
        : 0,
  };
}

export function formatHours(hours: number): string {
  const rounded = Number(hours.toFixed(1));
  return `${rounded} ${rounded === 1 ? "hr" : "hrs"}`;
}

export function formatKwh(kwh: number): string {
  return `${Number(kwh.toFixed(1))} kWh`;
}

export function formatCurrency(amount: number): string {
  return `₱${amount.toLocaleString("en-PH", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}

export function formatDate(dateString: string | null): string | null {
  if (!dateString) return null;
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
