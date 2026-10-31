"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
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
    <div className="space-y-5 print:space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-border/40 pb-4 print:pb-2">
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

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl print:hidden">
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
  const [showDetails, setShowDetails] = useState(false);
  const r = compareBills(before, after);
  const beforeMonth = shortMonth(before.billing_month);
  const afterMonth = shortMonth(after.billing_month);
  const dailyPercent = r.kwhPerDayChangePercent;
  const dailySame = dailyPercent === null || Math.abs(dailyPercent) < 0.05;
  const usedLessPerDay = !dailySame && r.kwhPerDayChange < 0;
  const billSame = Math.abs(r.amountChange) < 0.005;
  const billWord = r.amountChange < 0 ? "decrease" : "increase";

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
      detail: `${r.before.days} → ${r.after.days} days`,
      value: r.displayEffects.period,
    },
    {
      label: "Daily use",
      detail: `${r.before.kwhPerDay.toFixed(1)} → ${perDay(r.after.kwhPerDay)}`,
      value: r.displayEffects.dailyUse,
      highlight: true,
    },
    {
      label: "Effective cost per kWh",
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
    <div className="space-y-5 print:space-y-3">
      <section aria-labelledby="report-headline" className="space-y-3 print:break-inside-avoid">
        <h2 id="report-headline" className="sr-only">Result</h2>
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-6">
          <Fact
            icon={Receipt}
            tone="neutral"
            title={billSame ? "Bill unchanged" : `Bill ${billWord}d ${peso(Math.abs(r.amountChange))}`}
            detail={`${peso(before.amount_due_php)} → ${peso(after.amount_due_php)}${r.amountChangePercent === null || billSame ? "" : ` · ${changeWords(r.amountChangePercent)}`}`}
          />
          <Fact
            icon={dailySame ? Minus : usedLessPerDay ? TrendingDown : TrendingUp}
            tone={dailySame ? "neutral" : usedLessPerDay ? "good" : "bad"}
            title={
              dailyPercent === null
                ? `Daily use ${perDay(r.after.kwhPerDay)}`
                : dailySame
                  ? "Daily use unchanged"
                  : `Daily use ${usedLessPerDay ? "decreased" : "increased"} ${Math.abs(dailyPercent).toFixed(1)}%`
            }
            detail={`${r.before.kwhPerDay.toFixed(1)} → ${perDay(r.after.kwhPerDay)}`}
          />
        </div>
        <dl className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
          <PeriodLine month={beforeMonth} bill={before} />
          <PeriodLine month={afterMonth} bill={after} />
        </dl>
        {notes.length > 0 && (
          <ul className="list-disc space-y-1 rounded-xl border border-amber-500/30 bg-amber-500/10 py-2 pl-8 pr-4 text-sm text-amber-900 marker:text-amber-600 dark:text-amber-200 print:py-1.5 print:text-xs">
            {notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        )}
      </section>

      <section
        aria-labelledby="report-breakdown"
        className="rounded-2xl border bg-card p-4 sm:p-6 space-y-4 print:p-3 print:space-y-2 print:break-inside-avoid"
      >
        <div className="space-y-0.5">
          <h2 id="report-breakdown" className="text-lg font-bold">
            {billSame ? "How the bill breaks down" : `How the ${peso(Math.abs(r.amountChange))} ${billWord} breaks down`}
          </h2>
          <p className="text-sm text-muted-foreground">Calculated split, not proof of cause.</p>
        </div>
        <BillChangeChart parts={parts} total={r.displayEffects.total} />
      </section>

      <section className="rounded-2xl border print:border-0 print:break-inside-avoid">
        <button
          type="button"
          aria-expanded={showDetails}
          aria-controls="report-details"
          onClick={() => setShowDetails((open) => !open)}
          className="flex w-full items-center justify-between gap-2 rounded-2xl px-4 py-3 text-sm font-semibold hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-6 print:hidden"
        >
          {showDetails ? "Hide comparison details" : "View comparison details"}
          <ChevronDown className={cn("size-4 transition-transform", showDetails && "rotate-180")} />
        </button>
        <div id="report-details" className={cn("border-t print:border-0", !showDetails && "hidden print:block")}>
          <h2 className="hidden print:block text-base font-bold pb-1">Comparison details</h2>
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
          <div className="border-t px-4 sm:px-6 py-3 space-y-1 text-xs text-muted-foreground print:px-0 print:py-1.5">
            <h3 className="font-semibold text-foreground">How this is calculated</h3>
            <ul className="list-disc pl-4 space-y-0.5">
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

const cellClass = "px-4 sm:px-6 py-2.5 align-top print:px-0 print:pr-3 print:py-1";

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

function PeriodLine({ month, bill }: Readonly<{ month: string; bill: Bill }>) {
  return (
    <div className="flex gap-1.5">
      <dt className="font-semibold text-foreground">{month}</dt>
      <dd>
        {shortPeriod(bill)} · {billDays(bill)} days
      </dd>
    </div>
  );
}

function Fact({
  icon: Icon,
  tone,
  title,
  detail,
}: Readonly<{ icon: typeof Receipt; tone: "good" | "bad" | "neutral"; title: string; detail: string }>) {
  return (
    <div className="flex items-start gap-3">
      <span
        className={cn(
          "mt-1 flex size-9 shrink-0 items-center justify-center rounded-xl [print-color-adjust:exact]",
          tone === "good" && "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
          tone === "bad" && "bg-rose-500/15 text-rose-700 dark:text-rose-300",
          tone === "neutral" && "bg-muted text-foreground",
        )}
      >
        <Icon className="size-5" />
      </span>
      <div>
        <p className="text-2xl sm:text-[1.7rem] font-black leading-tight tracking-tight print:text-xl">{title}</p>
        <p className="text-sm text-muted-foreground tabular-nums">{detail}</p>
      </div>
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
