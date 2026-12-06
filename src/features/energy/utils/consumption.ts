import type { ApplianceResponse } from "../types/types";

/**
 * Appliances in order of monthly consumption, highest first.
 * Paused (inactive) appliances do not count toward the bill, so they go last.
 */
export function rankByConsumption(appliances: readonly ApplianceResponse[]): ApplianceResponse[] {
  return [...appliances].sort((a, b) => {
    if (a.is_active !== b.is_active) return a.is_active ? -1 : 1;
    return b.monthly_kwh - a.monthly_kwh;
  });
}

/** An appliance's share of the household's monthly kWh, in percent (0 when paused) */
export function consumptionShare(appliance: ApplianceResponse, totalKwh: number): number {
  return appliance.is_active && totalKwh > 0 ? (appliance.monthly_kwh / totalKwh) * 100 : 0;
}

/** "42%" for normal shares, "<1%" for tiny ones so a small appliance never reads 0% */
export function formatShare(share: number): string {
  if (share <= 0) return "0%";
  if (share < 1) return "<1%";
  return `${Math.round(share)}%`;
}
