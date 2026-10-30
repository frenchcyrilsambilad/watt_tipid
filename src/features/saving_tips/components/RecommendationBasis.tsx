"use client";

import Link from "next/link";
import { CalendarDays, Info, Receipt, Tag, Zap } from "lucide-react";
import { formatBillMonth, formatPeriod, peso, pricePerKwh } from "@/features/bills";
import { TipsBasisView, RATE_SOURCE_LABELS } from "../utils/basis.utils";
import { formatDate } from "../utils/saving_tips.utils";

/** "Where these tips come from": the bill, rate and assumptions behind the advice */
export function RecommendationBasisPanel({ view }: Readonly<{ view: TipsBasisView }>) {
  const { basis, fallbackRate, generatedAt } = view;
  const rate = basis?.electricity_rate_php_kwh ?? fallbackRate;
  const days = basis?.projection_days ?? 30;
  const bill = basis?.bill ?? null;

  return (
    <section
      aria-labelledby="tips-basis-heading"
      className="rounded-2xl border bg-card p-5 space-y-4"
    >
      <h2 id="tips-basis-heading" className="flex items-center gap-2 text-base font-bold">
        <Info className="size-4 text-primary" />
        Where these tips come from
      </h2>

      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
        <Item icon={Receipt} label="Bill looked at">
          {bill ? (
            <>
              {formatBillMonth(bill.billing_month)} bill
              <span className="block text-muted-foreground">
                {formatPeriod(bill.billing_period_start, bill.billing_period_end)}
              </span>
              <span className="block text-muted-foreground">
                {bill.kwh.toLocaleString("en-PH")} kWh · {peso(bill.amount_due_php)} ·{" "}
                {pricePerKwh(bill.effective_total_price_php_kwh)} (all charges)
              </span>
            </>
          ) : (
            <>
              {basis ? "No saved bill yet." : "Not recorded for these tips."} Worked out
              from your appliance list.
              <Link href="/bills" className="block font-semibold text-primary hover:underline">
                Add a bill for better tips
              </Link>
            </>
          )}
        </Item>
        <Item icon={Tag} label="Price used for savings">
          {rate != null ? `₱${rate.toFixed(2)} per kWh` : "Not available"}
          <span className="block text-muted-foreground">
            {basis ? RATE_SOURCE_LABELS[basis.rate_source] : "the rate used for these tips"}
          </span>
        </Item>
        <Item icon={Zap} label="How savings are counted">
          Watts × units × hours cut a day × {days} days × price
          <span className="block text-muted-foreground">for each appliance</span>
        </Item>
        <Item icon={CalendarDays} label="Made on">
          {generatedAt ? formatDate(generatedAt) : "Not yet"}
          {basis && (
            <span className="block text-muted-foreground">
              Your appliances then: about {basis.projected_monthly_kwh.toFixed(0)} kWh,{" "}
              {peso(basis.projected_monthly_cost_php)} a month
            </span>
          )}
        </Item>
      </dl>

      <p className="text-xs text-muted-foreground">
        {basis?.explanation ??
          "Every peso amount here is an estimate, not a measured saving. Your real bill also depends on how you actually use each appliance and on other charges."}
      </p>
    </section>
  );
}

function Item({
  icon: Icon,
  label,
  children,
}: Readonly<{ icon: typeof Info; label: string; children: React.ReactNode }>) {
  return (
    <div className="rounded-xl bg-muted/50 p-3">
      <dt className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
        <Icon className="size-3.5" />
        {label}
      </dt>
      <dd className="mt-1 font-medium">{children}</dd>
    </div>
  );
}
