/** Daily usage is stored as decimal hours; people enter and read it as hours and minutes. */

export const MAX_DAILY_HOURS = 24;

/** 1.5 -> { hours: 1, minutes: 30 }; rounds to the nearest minute */
export const splitHours = (value: number): { hours: number; minutes: number } => {
  const totalMinutes = Math.round((Number.isFinite(value) && value > 0 ? value : 0) * 60);
  return { hours: Math.floor(totalMinutes / 60), minutes: totalMinutes % 60 };
};

/** { hours: 1, minutes: 30 } -> 1.5, kept to 4 decimals so minutes round-trip exactly */
export const toHours = (hours: number, minutes: number): number => {
  const h = Number.isFinite(hours) && hours > 0 ? Math.floor(hours) : 0;
  const m = Number.isFinite(minutes) && minutes > 0 ? Math.floor(minutes) : 0;
  return Math.round(((h * 60 + m) / 60) * 10000) / 10000;
};

/** 1.5 -> "1 h 30 min", 0.25 -> "15 min", 8 -> "8 h" */
export const formatUsage = (value: number): string => {
  const { hours, minutes } = splitHours(value);
  if (hours === 0 && minutes === 0) return "0 min";
  if (hours === 0) return `${minutes} min`;
  if (minutes === 0) return `${hours} h`;
  return `${hours} h ${minutes} min`;
};

export interface QuickUsage {
  label: string;
  hours: number;
}

const q = (label: string, hours: number): QuickUsage => ({ label, hours });

/** Typical daily run times for each appliance category, used as one-tap suggestions */
export const QUICK_USAGE_BY_CATEGORY: Record<string, QuickUsage[]> = {
  Kitchen: [q("10 min", 1 / 6), q("15 min", 0.25), q("30 min", 0.5), q("1 h", 1), q("2 h", 2)],
  Cooling: [q("4 h", 4), q("6 h", 6), q("8 h", 8), q("10 h", 10), q("12 h", 12)],
  Entertainment: [q("1 h", 1), q("2 h", 2), q("4 h", 4), q("6 h", 6), q("8 h", 8)],
  Laundry: [q("15 min", 0.25), q("30 min", 0.5), q("1 h", 1), q("2 h", 2)],
  Lighting: [q("2 h", 2), q("4 h", 4), q("6 h", 6), q("8 h", 8), q("12 h", 12)],
  Devices: [q("1 h", 1), q("2 h", 2), q("4 h", 4), q("8 h", 8), q("24 h", 24)],
  Other: [q("15 min", 0.25), q("30 min", 0.5), q("1 h", 1), q("4 h", 4), q("24 h", 24)],
};

export const quickUsageFor = (category: string | undefined): QuickUsage[] =>
  QUICK_USAGE_BY_CATEGORY[category ?? ""] ?? QUICK_USAGE_BY_CATEGORY.Other;

/** Kept for callers that want a general set */
export const QUICK_USAGE = QUICK_USAGE_BY_CATEGORY.Other;
