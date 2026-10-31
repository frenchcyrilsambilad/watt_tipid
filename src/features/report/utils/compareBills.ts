import { Bill, billDays } from "@/features/bills";

export interface BillSide {
  bill: Bill;
  days: number;
  kwhPerDay: number;
  /** Effective billed amount per kWh (amount due / kWh), not proof of payment or a marginal tariff. */
  rate: number;
}

export interface BillComparisonResult {
  before: BillSide;
  after: BillSide;
  kwhChange: number;
  kwhChangePercent: number | null;
  amountChange: number;
  amountChangePercent: number | null;
  kwhPerDayChange: number;
  kwhPerDayChangePercent: number | null;
  /**
   * The peso change split in three (they add up to amountChange):
   * - periodEffect: from the bill covering more/fewer days, at the earlier daily use and rate
   * - dailyUseEffect: from using more/less kWh a day over the later period, at the earlier rate
   * - rateEffect (below): from the price per kWh changing, on the later kWh
   */
  periodEffect: number;
  dailyUseEffect: number;
  /** Presentation-only cent values; all three displayed parts sum to the displayed total. */
  displayEffects: { period: number; dailyUse: number; rate: number; total: number };
  /**
   * The peso change split in two (they add up to amountChange):
   * - usageEffect: from using more/less kWh, priced at the earlier rate
   * - rateEffect: from the price per kWh changing, on the later kWh
   */
  usageEffect: number;
  rateEffect: number;
}

const side = (bill: Bill): BillSide => {
  const days = billDays(bill);
  return {
    bill,
    days,
    kwhPerDay: days > 0 ? bill.kwh / days : bill.kwh,
    // The API's display rate is rounded. Use the original bill values so
    // rounding cannot create a false price/other-charge effect.
    rate: bill.kwh > 0 ? bill.amount_due_php / bill.kwh : 0,
  };
};

const percent = (change: number, base: number) =>
  base > 0 ? (change / base) * 100 : null;

/** Reconcile rounding for display without changing the full-precision decomposition. */
function displayEffects(period: number, dailyUse: number, rate: number, total: number) {
  const toCents = (value: number) => Math.sign(value) * Math.round(Math.abs(value) * 100 + 1e-8);
  const raw = [period, dailyUse, rate];
  const cents = raw.map(toCents);
  const totalCents = toCents(total);
  const correction = totalCents - cents.reduce((sum, value) => sum + value, 0);
  if (correction) {
    // Assign the rounding cent to the part furthest from its unrounded value in that direction.
    const errors = raw.map((value, i) => value * 100 - cents[i]);
    const index = errors.reduce((best, error, i) =>
      correction > 0 ? (error > errors[best] ? i : best) : (error < errors[best] ? i : best), 0);
    cents[index] += correction;
  }
  return { period: cents[0] / 100, dailyUse: cents[1] / 100, rate: cents[2] / 100, total: totalCents / 100 };
}

export function compareBills(beforeBill: Bill, afterBill: Bill): BillComparisonResult {
  const before = side(beforeBill);
  const after = side(afterBill);
  const kwhChange = after.bill.kwh - before.bill.kwh;
  const amountChange = after.bill.amount_due_php - before.bill.amount_due_php;
  const usageEffect = kwhChange * before.rate;
  const kwhPerDayChange = after.kwhPerDay - before.kwhPerDay;
  const periodEffect = (after.days - before.days) * before.kwhPerDay * before.rate;
  const dailyUseEffect = usageEffect - periodEffect;
  const rateEffect = amountChange - usageEffect;

  return {
    before,
    after,
    kwhChange,
    kwhChangePercent: percent(kwhChange, before.bill.kwh),
    amountChange,
    amountChangePercent: percent(amountChange, before.bill.amount_due_php),
    kwhPerDayChange,
    kwhPerDayChangePercent: percent(kwhPerDayChange, before.kwhPerDay),
    periodEffect,
    dailyUseEffect,
    displayEffects: displayEffects(periodEffect, dailyUseEffect, rateEffect, amountChange),
    usageEffect,
    rateEffect,
  };
}

/** Bills sorted oldest month first */
export const sortByMonth = (bills: Bill[]) =>
  [...bills].sort((a, b) => a.billing_month.localeCompare(b.billing_month));
