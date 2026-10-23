// Must match the backend: monthly kWh = watts x quantity x hours/day x 30 days / 1000.
export const DAYS_PER_MONTH = 30;

export function estimateMonthlyKwh(
  wattageWatts: number,
  dailyUsageHours: number,
  quantity = 1,
): number {
  return (wattageWatts * quantity * dailyUsageHours * DAYS_PER_MONTH) / 1000;
}

export function formatPeso(amount: number): string {
  return `₱${amount.toLocaleString("en-PH", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}
