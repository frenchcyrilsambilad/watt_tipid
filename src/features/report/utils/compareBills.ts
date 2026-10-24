import { Bill, periodDays } from "@/features/bills";

export interface BillSide {
  bill: Bill;
  days: number;
  kwhPerDay: number;
  /** Peso per kWh actually paid (amount / kWh) */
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
  /**
   * The peso change split in two (they add up to amountChange):
   * - usageEffect: from using more/less kWh, priced at the earlier rate
   * - rateEffect: from the price per kWh changing, on the later kWh
   */
  usageEffect: number;
  rateEffect: number;
}

const side = (bill: Bill): BillSide => {
  const days = periodDays(bill.billing_period_start, bill.billing_period_end);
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

export function compareBills(beforeBill: Bill, afterBill: Bill): BillComparisonResult {
  const before = side(beforeBill);
  const after = side(afterBill);
  const kwhChange = after.bill.kwh - before.bill.kwh;
  const amountChange = after.bill.amount_due_php - before.bill.amount_due_php;
  const usageEffect = kwhChange * before.rate;

  return {
    before,
    after,
    kwhChange,
    kwhChangePercent: percent(kwhChange, before.bill.kwh),
    amountChange,
    amountChangePercent: percent(amountChange, before.bill.amount_due_php),
    kwhPerDayChange: after.kwhPerDay - before.kwhPerDay,
    usageEffect,
    rateEffect: amountChange - usageEffect,
  };
}

/** Bills sorted oldest month first */
export const sortByMonth = (bills: Bill[]) =>
  [...bills].sort((a, b) => a.billing_month.localeCompare(b.billing_month));
