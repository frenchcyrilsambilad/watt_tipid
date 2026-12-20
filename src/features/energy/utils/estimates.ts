// Must match the backend (app/utils/energy_calc.py):
// monthly kWh = watts x quantity x hours/day x 30 days x running share % / 100 x days per week / 7 / 1000.
export const DAYS_PER_MONTH = 30;

/** Share of the on-hours an appliance draws its rated watts. 100 = full power the whole time. */
export const DEFAULT_DUTY_CYCLE_PERCENT = 100;
/** Days per week an appliance is used. 7 = every day. */
export const DEFAULT_DAYS_PER_WEEK = 7;

/** Fraction of the plain "watts x hours x 30 days" estimate actually used */
export function usageFactor(
  dutyCyclePercent: number = DEFAULT_DUTY_CYCLE_PERCENT,
  daysPerWeek: number = DEFAULT_DAYS_PER_WEEK,
): number {
  const duty = Number.isFinite(dutyCyclePercent) && dutyCyclePercent > 0 ? Math.min(100, dutyCyclePercent) : DEFAULT_DUTY_CYCLE_PERCENT;
  const days = Number.isFinite(daysPerWeek) && daysPerWeek > 0 ? Math.min(7, daysPerWeek) : DEFAULT_DAYS_PER_WEEK;
  return (duty / 100) * (days / 7);
}

/** Days of use in a 30-day month: 5 days a week -> about 21.4 days */
export function usageDaysPerMonth(daysPerWeek: number = DEFAULT_DAYS_PER_WEEK): number {
  return (DAYS_PER_MONTH * usageFactor(100, daysPerWeek));
}

export function estimateMonthlyKwh(
  wattageWatts: number,
  dailyUsageHours: number,
  quantity = 1,
  dutyCyclePercent: number = DEFAULT_DUTY_CYCLE_PERCENT,
  daysPerWeek: number = DEFAULT_DAYS_PER_WEEK,
): number {
  return (
    (wattageWatts * quantity * dailyUsageHours * DAYS_PER_MONTH * usageFactor(dutyCyclePercent, daysPerWeek)) / 1000
  );
}

export interface DutyCyclePreset {
  key: "fridge" | "inverter-ac" | "ac" | "full";
  label: string;
  percent: number;
}

/**
 * Typical running shares. Compressors switch on and off (inverters slow down),
 * so these appliances use less than nameplate watts x hours. Households can change them.
 */
export const DUTY_CYCLE_PRESETS: readonly DutyCyclePreset[] = [
  { key: "fridge", label: "Refrigerator / freezer", percent: 40 },
  { key: "inverter-ac", label: "Inverter aircon", percent: 60 },
  { key: "ac", label: "Non-inverter aircon", percent: 85 },
  { key: "full", label: "Full power the whole time", percent: 100 },
];

/** The preset that fits an appliance name, or null when nothing fits (then 100% is right) */
export function suggestedDutyCycle(name: string | undefined): DutyCyclePreset | null {
  const text = (name ?? "").toLowerCase();
  const find = (key: DutyCyclePreset["key"]) => DUTY_CYCLE_PRESETS.find((p) => p.key === key) ?? null;
  // "Refrigerator (average draw)" and similar already include cycling in their watts
  if (/\baverage\b|\bavg\b/.test(text)) return null;
  if (/\b(ref|fridge|freezer)|refriger/.test(text)) return find("fridge");
  if (/air ?con|\bac\b|\baircon|split ?type|window ?type/.test(text)) {
    return /non[- ]?inverter/.test(text) ? find("ac") : /inverter/.test(text) ? find("inverter-ac") : find("ac");
  }
  return null;
}

export function formatPeso(amount: number): string {
  return `₱${amount.toLocaleString("en-PH", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}
