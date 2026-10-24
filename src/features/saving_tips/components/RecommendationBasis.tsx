"use client";

import Link from "next/link";
import { CalendarDays, Info, Receipt, Tag, Zap } from "lucide-react";
import { formatBillMonth, formatPeriod, peso } from "@/features/bills";
import { TipsBasisView, RATE_SOURCE_LABELS } from "../utils/basis.utils";
import { formatDate } from "../utils/saving_tips.utils";

/** "Where these tips come from": the bill, rate and assumptions behind the advice */
export function RecommendationBasis({ view }: Readonly<{ view: TipsBasisView }>) {
  const { basis, fallbackRate, generatedAt } = view;
  const rate = basis?.rate_php_kwh ?? fallbackRate;
  const days = basis?.days_per_month ?? 30;
  const hasBill = Boolean(basis?.bill_month);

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
        <Item icon={Receipt} label="Bill used">
          {hasBill && basis ? (
            <>
              {formatBillMonth(basis.bill_month as string)} bill
              {basis.bill_period_start && basis.bill_period_end && (
                <span className="block text-muted-foreground">
                  {formatPeriod(basis.bill_period_start, basis.bill_period_end)}
                </span>
              )}
              {basis.bill_kwh != null && basis.bill_amount_php != null && (
                <span className="block text-muted-foreground">
                  {basis.bill_kwh.toLocaleString("en-PH")} kWh · {peso(basis.bill_amount_php)}
                </span>
              )}
            </>
          ) : (
            <>
              No bill. Worked out from your appliance list.
              <Link href="/bills" className="block font-semibold text-primary hover:underline">
                Add a bill for better tips
              </Link>
            </>
          )}
        </Item>
        <Item icon={Tag} label="Price per kWh">
          {rate != null ? `₱${rate.toFixed(2)}` : "Not available"}
          <span className="block text-muted-foreground">
            {basis ? RATE_SOURCE_LABELS[basis.rate_source] : "the rate used for these tips"}
          </span>
        </Item>
        <Item icon={Zap} label="How savings are counted">
          Hours cut per day × wattage × {days} days
          <span className="block text-muted-foreground">per month, for each appliance</span>
        </Item>
        <Item icon={CalendarDays} label="Made on">
          {generatedAt ? formatDate(generatedAt) : "Not yet"}
          <span className="block text-muted-foreground">Based on your appliances that day</span>
        </Item>
      </dl>

      <p className="text-xs text-muted-foreground">
        Every peso amount here is an <strong>estimate</strong>, not a measured
        saving. Your real bill also depends on how you actually use each
        appliance and on other charges from your provider.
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
