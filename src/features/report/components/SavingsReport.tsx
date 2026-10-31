"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  Minus,
  Printer,
  Receipt,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FormSelect } from "@/shared/ui/FormSelect";
import { ErrorScreen } from "@/shared/ui/ErrorScreen";
import { useAuth } from "@/features/authentication";
import {
  Bill,
  billDays,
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
    label: formatBillMonth(b.billing_month),
  }));

  return (
    <div className="space-y-5 print:space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 print:border-b print:pb-2">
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
          className="gap-2 rounded-xl bg-card shadow-sm self-start sm:self-auto print:hidden"
        >
          <Printer className="size-4" />
          Print or save as PDF
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-2xl border bg-card p-4 shadow-sm sm:grid-cols-2 print:hidden">
        <div className="min-w-0 space-y-2">
          <FormSelect
            id="report-before"
            label="Earlier bill"
            options={options}
            value={before.id}
            onChange={(e) => setBeforeId(e.target.value)}
            aria-describedby="report-before-summary"
          />
          <p id="report-before-summary" className="text-sm text-muted-foreground tabular-nums">
            {billDays(before)} days · {peso(before.amount_due_php)}
          </p>
        </div>
        <div className="min-w-0 space-y-2">
          <FormSelect
            id="report-after"
            label="Later bill"
            options={options}
            value={after.id}
            onChange={(e) => setAfterId(e.target.value)}
            aria-describedby="report-after-summary"
          />
          <p id="report-after-summary" className="text-sm text-muted-foreground tabular-nums">
            {billDays(after)} days · {peso(after.amount_due_php)}
          </p>
        </div>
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
  const [showDetails, setShowDetails] = useState(false);
  const r = compareBills(before, after);
  const beforeMonth = shortMonth(before.billing_month);
  const afterMonth = shortMonth(after.billing_month);
  const dailyPercent = r.kwhPerDayChangePercent;
  const dailySame = dailyPercent === null || Math.abs(dailyPercent) < 0.05;
  const usedLessPerDay = !dailySame && r.kwhPerDayChange < 0;
  const billSame = Math.abs(r.amountChange) < 0.005;
  const billWord = r.amountChange < 0 ? "decrease" : "increase";
  const months = monthTags(before.billing_month, after.billing_month);

  // Only the warnings that make the two bills harder to compare
  const notes: string[] = [];
  if (r.amountChange < 0 && !usedLessPerDay) {
    notes.push("Daily use didn't fall, so the lower bill isn't from using less.");
  } else if (r.amountChange > 0 && usedLessPerDay) {
    notes.push("Daily use fell; billing days or cost per kWh raised the bill.");
  }
  if (before.provider.trim().toLowerCase() !== after.provider.trim().toLowerCase()) {
    notes.push(`Different providers (${before.provider} vs ${after.provider}): charges may not compare.`);
  }
  const overlap = sharedDates(before, after);
  if (overlap) {
    notes.push(`Periods overlap ${overlap}: those days are in both bills.`);
  }

  const parts: BillChangePart[] = [
    {
      label: "Billing days",
      before: `${r.before.days} days`,
      after: `${r.after.days} days`,
      value: r.displayEffects.period,
      tone: "neutral",
    },
    {
      label: "Daily use",
      before: r.before.kwhPerDay.toFixed(1),
      after: perDay(r.after.kwhPerDay),
      value: r.displayEffects.dailyUse,
      // Coloured by how daily use moved, not by its effect on the bill
      tone: dailySame ? "neutral" : usedLessPerDay ? "down" : "up",
    },
    {
      label: "Effective cost per kWh",
      before: peso(r.before.rate),
      after: peso(r.after.rate),
      value: r.displayEffects.rate,
      tone: "neutral",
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
    <div className="space-y-5 print:space-y-3">
      {/* WattTipid's shared green palette; print uses an outline to save ink. */}
      <section
        aria-labelledby="report-headline"
        className="grid gap-y-5 rounded-3xl bg-linear-to-br from-primary to-chart-5 p-6 text-primary-foreground shadow-md sm:grid-cols-[1.35fr_1fr] sm:p-8 print:break-inside-avoid print:border-2 print:border-primary print:bg-none print:p-5 print:text-foreground print:shadow-none"
      >
        <div>
          <p className={eyebrow}>Bill difference</p>
          <h2 id="report-headline" className="mt-2 text-[2.75rem] font-extrabold leading-none tracking-[-0.035em] tabular-nums sm:text-6xl print:text-5xl">
            <span className="sr-only">{billSame ? "Bill unchanged: " : `Bill ${billWord}d by `}</span>
            {billSame ? peso(0) : `${r.amountChange < 0 ? "−" : "+"}${peso(Math.abs(r.amountChange))}`}
          </h2>
          <p className="mt-3 text-sm text-primary-foreground/90 tabular-nums print:text-foreground/80">
            {billSame || r.amountChangePercent === null
              ? `Your bill ${billSame ? "stayed the same" : `${billWord}d`}`
              : `Your bill ${billWord}d ${Math.abs(r.amountChangePercent).toFixed(1)}%`}
            <br />
            <strong className="font-semibold text-primary-foreground print:text-foreground">{peso(before.amount_due_php)}</strong>
            {" → "}
            <strong className="font-semibold text-primary-foreground print:text-foreground">{peso(after.amount_due_php)}</strong>
          </p>
        </div>

        <div className="flex flex-col justify-center border-t border-primary-foreground/20 pt-5 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-8 print:border-primary/20">
          <p className={eyebrow}>Daily electricity use</p>
          <p className="mt-2 flex flex-wrap items-center gap-3 text-[2rem] font-extrabold tracking-[-0.03em] tabular-nums sm:text-4xl print:text-3xl">
            {dailyPercent === null
              ? perDay(r.after.kwhPerDay)
              : dailySame
                ? "0.0%"
                : `${usedLessPerDay ? "−" : "+"}${Math.abs(dailyPercent).toFixed(1)}%`}
            <DirectionPill tone={dailySame ? "neutral" : usedLessPerDay ? "down" : "up"} />
          </p>
          <p className="mt-1 text-sm text-primary-foreground/90 tabular-nums print:text-foreground/85">
            {r.before.kwhPerDay.toFixed(1)} → {perDay(r.after.kwhPerDay)}
          </p>
          <p className="mt-1.5 text-xs text-primary-foreground/85 print:text-muted-foreground">
            Average per day, so bills of different lengths compare more fairly.
          </p>
        </div>

        <dl className="flex flex-col gap-2 border-t border-primary-foreground/20 pt-4 sm:col-span-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3 print:border-primary/20 print:pt-3">
          <PeriodChip label="Earlier" month={beforeMonth} bill={before} />
          <ArrowRight aria-hidden className="hidden size-4 text-primary-foreground/85 sm:block print:text-primary" />
          <PeriodChip label="Later" month={afterMonth} bill={after} />
        </dl>
      </section>

      {notes.length > 0 && (
        <section aria-label="Before you compare" className="flex gap-2.5 px-1 text-[13.5px] leading-snug text-amber-900/90 dark:text-amber-200 print:text-xs">
          <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0 text-amber-600" />
          <ul className="space-y-0.5">
            {notes.map((note) => (
              <li key={note} className="before:mr-1.5 before:font-extrabold before:text-amber-600 before:content-['·']">
                {note}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section
        aria-labelledby="report-breakdown"
        className={cn(panel, "space-y-3 p-5 sm:p-7 print:space-y-1 print:p-4")}
      >
        <div>
          <h2 id="report-breakdown" className="text-xl font-bold tracking-tight sm:text-[21px]">
            {billSame ? "How the bill breaks down" : `How the ${peso(Math.abs(r.amountChange))} ${billWord} breaks down`}
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">Calculated split, not proof of cause.</p>
        </div>
        <BillChangeChart
          parts={parts}
          total={{
            label: "Bill change",
            before: peso(before.amount_due_php),
            after: peso(after.amount_due_php),
            value: r.displayEffects.total,
          }}
          months={months}
        />
      </section>

      <section className={cn(panel, "print:border-0")}>
        <button
          type="button"
          aria-expanded={showDetails}
          aria-controls="report-details"
          onClick={() => setShowDetails((open) => !open)}
          className="flex w-full items-center justify-between gap-2 rounded-2xl px-5 py-4 text-left text-sm font-semibold hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-7 print:hidden"
        >
          <span>
            {showDetails ? "Hide comparison details" : "View comparison details"}
            <span className="ml-2 hidden text-[13px] font-normal text-muted-foreground sm:inline">
              Bill table and how this is calculated
            </span>
          </span>
          <ChevronDown className={cn("size-4 shrink-0 transition-transform", showDetails && "rotate-180")} />
        </button>
        <div id="report-details" className={cn("border-t print:border-0", !showDetails && "hidden print:block")}>
          <h2 className="hidden pb-1 text-base font-bold print:block">Comparison details</h2>
          <table className="w-full text-sm">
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
          <div className="space-y-1 border-t px-5 py-3 text-xs text-muted-foreground sm:px-7 print:px-0 print:py-1.5">
            <h3 className="font-semibold text-foreground">How this is calculated</h3>
            <ul className="list-disc space-y-0.5 pl-4">
              <li>Daily use is kWh ÷ billing days. Weather, household activity and appliances can also change it.</li>
              <li>
                Effective billed cost per kWh is the amount due ÷ kWh, so it includes every recorded charge and
                adjustment. It may differ from the utility&apos;s tariff rate.
              </li>
              <li>
                The breakdown prices the change in billing days at the earlier daily use and cost, then the change in
                daily use at the earlier cost, then the cost change on the later kWh. The parts add up to the bill
                change but don&apos;t prove what caused it.
              </li>
              <li>From the bills saved in My Bills.</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}

const panel =
  "rounded-2xl border bg-card text-card-foreground shadow-sm print:break-inside-avoid print:shadow-none";

const eyebrow = "text-xs font-semibold uppercase tracking-wider text-primary-foreground/85 print:text-primary";

const cellClass = "px-4 sm:px-7 py-2.5 align-top print:px-0 print:pr-3 print:py-1";

/** "Sep 2026" */
const shortMonth = (month: string) =>
  new Date(`${month}-01T00:00:00`).toLocaleDateString("en-PH", { month: "short", year: "numeric" });

/** "Aug" and "Sep", adding the year when both bills share a month name */
const monthTags = (before: string, after: string): [string, string] => {
  const tag = (month: string, withYear: boolean) =>
    new Date(`${month}-01T00:00:00`).toLocaleDateString("en-PH", withYear ? { month: "short", year: "2-digit" } : { month: "short" });
  const withYear = before.slice(5) === after.slice(5);
  return [tag(before, withYear), tag(after, withYear)];
};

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

function PeriodChip({ label, month, bill }: Readonly<{ label: string; month: string; bill: Bill }>) {
  return (
    <div className="min-w-0 rounded-xl bg-primary-foreground/10 px-3 py-2 text-sm text-primary-foreground/90 print:bg-transparent print:px-0 print:py-0 print:text-foreground/80">
      <dt className="inline">
        <span className="mr-1.5 text-xs font-semibold uppercase tracking-wider text-primary-foreground/85 print:text-primary">{label}</span>
        <span className="mr-1.5 whitespace-nowrap font-semibold text-primary-foreground print:text-foreground">{month}</span>
      </dt>
      <dd className="block sm:inline print:block">
        {shortPeriod(bill)} · {billDays(bill)} days
      </dd>
    </div>
  );
}

function DirectionPill({ tone }: Readonly<{ tone: "up" | "down" | "neutral" }>) {
  const Icon = tone === "up" ? TrendingUp : tone === "down" ? TrendingDown : Minus;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold tracking-normal [print-color-adjust:exact]",
        tone === "up" && "bg-rose-50 text-rose-800 print:bg-rose-100",
        tone === "down" && "bg-emerald-50 text-emerald-800 print:bg-emerald-100",
        tone === "neutral" && "bg-primary-foreground/15 text-primary-foreground print:bg-muted print:text-foreground",
      )}
    >
      <Icon aria-hidden className="size-3.5" />
      {tone === "up" ? "Increased" : tone === "down" ? "Decreased" : "No change"}
    </span>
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
