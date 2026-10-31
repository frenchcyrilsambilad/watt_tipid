"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Printer,
  Receipt,
  Scale,
  TrendingDown,
  TrendingUp,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { FormSelect } from "@/shared/ui/FormSelect";
import { ErrorScreen } from "@/shared/ui/ErrorScreen";
import { useAuth } from "@/features/authentication";
import {
  Bill,
  billDays,
  changeWords,
  formatBillDate,
  formatBillMonth,
  peso,
  useBills,
} from "@/features/bills";
import { cn } from "@/lib/utils";
import { compareBills, sortByMonth } from "../utils/compareBills";
import { BillChangeChart, BillChangePart } from "./BillChangeChart";

const kwh = (value: number) =>
  `${value.toLocaleString("en-PH", { maximumFractionDigits: 1 })} kWh`;

export function SavingsReport() {
  const { bills, isLoading, error } = useBills();
  const { user } = useAuth();
  const sorted = useMemo(() => sortByMonth(bills), [bills]);
  const [beforeId, setBeforeId] = useState("");
  const [afterId, setAfterId] = useState("");

  if (isLoading) {
    return (
      <div className="space-y-6" role="status" aria-label="Loading your report">
        <Skeleton className="h-10 w-72 rounded-xl" />
        <Skeleton className="h-40 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }

  if (error) {
    return <ErrorScreen title="Couldn't load your bills" homeHref="/bills" homeLabel="Go to My Bills" />;
  }

  if (sorted.length < 2) {
    return <NotEnoughBills count={sorted.length} />;
  }

  // Default: the latest bill against the one before it
  const before = sorted.find((b) => b.id === beforeId) ?? sorted[sorted.length - 2];
  const after = sorted.find((b) => b.id === afterId) ?? sorted[sorted.length - 1];
  const isOrderValid = before.billing_month < after.billing_month;
  const options = sorted.map((b) => ({
    value: b.id,
    label: `${formatBillMonth(b.billing_month)} · ${billDays(b)} days · ${peso(b.amount_due_php)}`,
  }));

  return (
    <div className="space-y-6 print:space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border/40 pb-6 print:pb-2">
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold tracking-tight print:text-2xl">Savings Report</h1>
          <p className="text-sm text-muted-foreground print:hidden">
            Compare two saved bills.
          </p>
          <p className="hidden print:block text-sm">
            {user ? `${user.first_name} ${user.last_name} · ` : ""}
            Made with WattTipid on{" "}
            {new Date().toLocaleDateString("en-PH", { dateStyle: "long" })}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => window.print()}
          disabled={!isOrderValid}
          className="gap-2 rounded-xl self-start sm:self-auto print:hidden"
        >
          <Printer className="size-4" />
          Print or save as PDF
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl print:hidden">
        <FormSelect
          id="report-before"
          label="Earlier bill"
          options={options}
          value={before.id}
          onChange={(e) => setBeforeId(e.target.value)}
        />
        <FormSelect
          id="report-after"
          label="Later bill"
          options={options}
          value={after.id}
          onChange={(e) => setAfterId(e.target.value)}
        />
      </div>

      {isOrderValid ? (
        <ReportBody before={before} after={after} />
      ) : (
        <p role="alert" className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-900 dark:text-amber-200">
          Pick an earlier month on the left and a later month on the right.
        </p>
      )}
    </div>
  );
}

function ReportBody({ before, after }: Readonly<{ before: Bill; after: Bill }>) {
  const r = compareBills(before, after);
  const beforeMonth = shortMonth(before.billing_month);
  const afterMonth = shortMonth(after.billing_month);
  const dayDiff = r.after.days - r.before.days;
  const dailyPercent = r.kwhPerDayChangePercent;
  const dailySame = dailyPercent === null || Math.abs(dailyPercent) < 0.05;
  const usedLessPerDay = !dailySame && r.kwhPerDayChange < 0;

  const headline =
    Math.abs(r.amountChange) < 0.005
      ? "Your bill stayed the same"
      : `Your bill was ${peso(Math.abs(r.amountChange))} ${r.amountChange < 0 ? "lower" : "higher"}`;

  // Only call out what makes the two bills harder to compare
  const notes: string[] = [];
  if (r.amountChange < 0 && !usedLessPerDay) {
    notes.push("Daily use didn't go down, so the lower total isn't from using less electricity.");
  } else if (r.amountChange > 0 && usedLessPerDay) {
    notes.push("Daily use went down. The billing days or effective cost per kWh raised the total.");
  }
  if (before.provider.trim().toLowerCase() !== after.provider.trim().toLowerCase()) {
    notes.push(
      `The bills are from different providers (${before.provider} and ${after.provider}), so their charges may not compare directly.`,
    );
  }
  const overlap = sharedDates(before, after);
  if (overlap) {
    notes.push(`The billing periods overlap (${overlap}), so some days are counted in both bills.`);
  }

  const parts: BillChangePart[] = [
    {
      label: "Billing days",
      detail: `${r.before.days} → ${r.after.days} days`,
      value: r.displayEffects.period,
    },
    {
      label: "Daily use",
      detail: `${perDay(r.before.kwhPerDay)} → ${perDay(r.after.kwhPerDay)}`,
      value: r.displayEffects.dailyUse,
      highlight: true,
    },
    {
      label: "Effective billed cost per kWh",
      detail: `${peso(r.before.rate)} → ${peso(r.after.rate)}`,
      value: r.displayEffects.rate,
    },
  ];

  // Names and dates may wrap on phones; numbers stay on one line
  const rows: { label: string; before: string; after: string; wrap?: boolean }[] = [
    { label: "Provider", before: before.provider, after: after.provider, wrap: true },
    { label: "Billing period", before: shortPeriod(before), after: shortPeriod(after), wrap: true },
    { label: "Days", before: `${r.before.days}`, after: `${r.after.days}` },
    { label: "Electricity used", before: kwh(before.kwh), after: kwh(after.kwh) },
    { label: "Daily use", before: perDay(r.before.kwhPerDay), after: perDay(r.after.kwhPerDay) },
    { label: "Amount due", before: peso(before.amount_due_php), after: peso(after.amount_due_php) },
    { label: "Effective billed cost per kWh", before: peso(r.before.rate), after: peso(r.after.rate) },
  ];

  return (
    <div className="space-y-6 print:space-y-3">
      <section
        aria-labelledby="report-headline"
        className="rounded-3xl border bg-card p-5 sm:p-7 space-y-5 print:p-4 print:space-y-3 print:break-inside-avoid"
      >
        <div className="space-y-2">
          <h2 id="report-headline" className="text-2xl sm:text-3xl font-black tracking-tight print:text-2xl">
            {headline}
          </h2>
          <dl className="grid gap-1 text-sm text-muted-foreground sm:grid-cols-2 sm:gap-4">
            <PeriodLine label={`Earlier · ${beforeMonth}`} bill={before} />
            <PeriodLine label={`Later · ${afterMonth}`} bill={after} />
          </dl>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Tile
            icon={Receipt}
            label="Bill total"
            value={peso(after.amount_due_php)}
            was={peso(before.amount_due_php)}
            change={r.amountChangePercent === null ? null : changeWords(r.amountChangePercent)}
            tone="neutral"
            note={
              dayDiff === 0
                ? "Both bills cover the same number of days."
                : `The later bill covers ${Math.abs(dayDiff)} ${dayDiff < 0 ? "fewer" : "more"} ${Math.abs(dayDiff) === 1 ? "day" : "days"}.`
            }
          />
          <Tile
            icon={usedLessPerDay ? TrendingDown : TrendingUp}
            label="Daily electricity use"
            value={perDay(r.after.kwhPerDay)}
            was={perDay(r.before.kwhPerDay)}
            change={dailyPercent === null ? null : dailySame ? "no change" : changeWords(dailyPercent)}
            tone={dailySame ? "neutral" : usedLessPerDay ? "good" : "bad"}
            note="Average kWh per day over each billing period."
          />
        </div>

        {notes.length > 0 && (
          <ul className="list-disc space-y-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 py-2.5 pl-8 pr-4 text-sm text-amber-900 marker:text-amber-600 dark:text-amber-200 print:space-y-0.5 print:py-1.5 print:text-xs">
            {notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        )}
      </section>

      <Card className="rounded-2xl shadow-sm py-0 print:break-inside-avoid">
        <CardContent className="p-5 sm:p-6 space-y-4 print:p-3 print:space-y-2">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Scale className="size-4" />
              Breakdown of the bill difference
            </h2>
            <p className="text-xs text-muted-foreground">
              Calculated from the two bills, not proof of what caused the change. Bars to the left lower the difference; bars to the right raise it. Daily use can also change with weather and household activity.
            </p>
          </div>
          <BillChangeChart parts={parts} total={r.displayEffects.total} />
        </CardContent>
      </Card>

      <Card className="rounded-2xl shadow-sm overflow-hidden py-0 gap-0 print:break-inside-avoid">
        <CardContent className="p-0">
          <h2 className="flex items-center gap-2 text-base font-bold px-5 sm:px-6 pt-5 print:px-3 print:pt-3">
            <Zap className="size-4" />
            The two bills
          </h2>
          <table className="w-full text-sm mt-2">
            <caption className="sr-only">Details of the earlier and later bill</caption>
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th scope="col" className={cellClass}><span className="sr-only">Detail</span></th>
                <th scope="col" className={cn(cellClass, "font-semibold")}>{beforeMonth}</th>
                <th scope="col" className={cn(cellClass, "font-semibold")}>{afterMonth}</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((row) => (
                <tr key={row.label}>
                  <th scope="row" className={cn(cellClass, "text-left font-semibold sm:whitespace-nowrap")}>{row.label}</th>
                  <td className={cn(cellClass, "tabular-nums", !row.wrap && "whitespace-nowrap")}>{row.before}</td>
                  <td className={cn(cellClass, "tabular-nums", !row.wrap && "whitespace-nowrap")}>{row.after}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {/* Inside the card so print never leaves it alone on a page */}
          <p className="border-t px-4 sm:px-6 py-3 text-xs text-muted-foreground print:px-3 print:py-1.5">
            From the bills saved in My Bills. Effective billed cost per kWh is the amount due ÷ kWh, so it includes every recorded charge and adjustment. It may differ from the utility&apos;s tariff rate.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

const cellClass = "px-4 sm:px-6 py-2.5 align-top print:px-3 print:py-1";

/** "Sep 2026" */
const shortMonth = (month: string) =>
  new Date(`${month}-01T00:00:00`).toLocaleDateString("en-PH", { month: "short", year: "numeric" });

const perDay = (value: number) => `${value.toFixed(1)} kWh/day`;

/** "Aug 3 – Sep 7, 2026", keeping both years only when they differ */
const shortPeriod = (bill: Bill) => {
  const start = formatBillDate(bill.billing_period_start);
  const end = formatBillDate(bill.billing_period_end);
  const sameYear = bill.billing_period_start.slice(0, 4) === bill.billing_period_end.slice(0, 4);
  return `${sameYear ? start.replace(/, \d{4}$/, "") : start} – ${end}`;
};

/**
 * Dates both periods cover, or null. A shared meter-reading day (one bill ends
 * the day the next starts) is normal and not reported.
 */
const sharedDates = (a: Bill, b: Bill) => {
  const start = a.billing_period_start > b.billing_period_start ? a.billing_period_start : b.billing_period_start;
  const end = a.billing_period_end < b.billing_period_end ? a.billing_period_end : b.billing_period_end;
  if (start >= end) return null;
  return shortPeriod({ ...a, billing_period_start: start, billing_period_end: end });
};

function PeriodLine({ label, bill }: Readonly<{ label: string; bill: Bill }>) {
  return (
    <div>
      <dt className="font-semibold text-foreground">{label}</dt>
      <dd>
        {shortPeriod(bill)} ({billDays(bill)} days)
      </dd>
    </div>
  );
}

function Tile({
  icon: Icon,
  label,
  value,
  was,
  change,
  tone,
  note,
}: Readonly<{
  icon: typeof Zap;
  label: string;
  value: string;
  was: string;
  change: string | null;
  tone: "good" | "bad" | "neutral";
  note: string;
}>) {
  return (
    <div className="rounded-2xl border bg-muted/30 p-4 space-y-1 print:p-2.5">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
        <Icon className="size-3.5" />
        {label}
      </p>
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className="text-2xl font-black tracking-tight tabular-nums">{value}</span>
        {change && (
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-xs font-bold [print-color-adjust:exact]",
              tone === "good" && "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
              tone === "bad" && "bg-rose-500/15 text-rose-700 dark:text-rose-300",
              tone === "neutral" && "bg-muted text-foreground",
            )}
          >
            {change}
          </span>
        )}
      </p>
      <p className="text-xs text-muted-foreground">Was {was}</p>
      <p className="text-xs text-muted-foreground">{note}</p>
    </div>
  );
}

function NotEnoughBills({ count }: Readonly<{ count: number }>) {
  return (
    <div className="space-y-6">
      <div className="space-y-1 border-b border-border/40 pb-6">
        <h1 className="text-3xl font-extrabold tracking-tight">Savings Report</h1>
        <p className="text-sm text-muted-foreground">Compare two saved bills.</p>
      </div>
      <div className="flex flex-col items-center text-center gap-3 rounded-2xl border border-dashed p-8 sm:p-12">
        <div className="p-4 rounded-full bg-primary/10 text-primary">
          <Receipt className="size-8" />
        </div>
        <h2 className="text-xl font-bold">
          {count === 0 ? "Add your bills to get a report" : "Add one more bill to compare"}
        </h2>
        <p className="text-sm text-muted-foreground max-w-md">
          {count === 0
            ? "Save two months of VECO bills in My Bills to compare them."
            : "You have one bill saved. Add the bill from another month and we'll compare the two."}
        </p>
        <Link href="/bills">
          <Button className="rounded-xl gap-2">
            Go to My Bills
            <ArrowRight className="size-4" />
          </Button>
        </Link>
      </div>
    </div>
  );
}
