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

/** One-tap usage choices in the appliance form, in hours */
export const QUICK_USAGE = [
  { label: "15 min", hours: 0.25 },
  { label: "30 min", hours: 0.5 },
  { label: "1 h", hours: 1 },
  { label: "8 h", hours: 8 },
  { label: "24 h", hours: 24 },
] as const;
