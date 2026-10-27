import { Bill } from "@/features/bills";
import { Challenge } from "../types";

export const CHALLENGE_DAYS = 30;
export const GOAL_OPTIONS = [5, 10, 15, 20] as const;
export const DEFAULT_GOAL = 10;

/** Today's date (YYYY-MM-DD) in the Philippines, where bill dates live */
export function todayInManila(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });
}

/** A challenge timestamp as a Manila calendar date (YYYY-MM-DD) */
export function manilaDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });
}

export function formatManilaDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-PH", {
    timeZone: "Asia/Manila",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/**
 * The bill a new challenge must start from: the most recent saved bill
 * whose billing period has already ended (the backend enforces the same).
 */
export function findBaselineBill(bills: Bill[]): Bill | null {
  const today = todayInManila();
  const ended = bills.filter((b) => b.billing_period_end <= today);
  if (ended.length === 0) return null;
  return [...ended].sort((a, b) =>
    a.billing_period_end === b.billing_period_end
      ? a.id.localeCompare(b.id)
      : a.billing_period_end.localeCompare(b.billing_period_end),
  )[ended.length - 1];
}

/**
 * Saved bills that can finish the challenge: later than the starting bill,
 * covering the challenge's last day, same provider.
 */
export function findFollowUpBills(challenge: Challenge, bills: Bill[]): Bill[] {
  const end = manilaDate(challenge.ends_at);
  const today = todayInManila();
  const provider = challenge.baseline.provider.trim().toLowerCase();
  return bills.filter(
    (b) =>
      b.id !== challenge.baseline.id &&
      b.billing_period_end <= today &&
      b.billing_period_start > challenge.baseline.period_end &&
      b.billing_period_start <= end &&
      b.billing_period_end >= end &&
      b.provider.trim().toLowerCase() === provider,
  );
}

export const kwhText = (value: number) =>
  `${Math.abs(value).toLocaleString("en-PH", { maximumFractionDigits: 1 })} kWh`;
