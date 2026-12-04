"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  ChevronDown,
  Printer,
  Receipt,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FormSelect } from "@/shared/ui/FormSelect";
import { PrintFooterNote, PrintLetterhead } from "@/shared/ui/PrintLetterhead";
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
import { billStory, DriverKey } from "../utils/reportStory";
import { BillWaterfall, WaterfallStep } from "./BillWaterfall";

const kwh = (value: number) =>
  `${value.toLocaleString("en-PH", { maximumFractionDigits: 1 })} kWh`;

export function SavingsReport({ protectedInput = false }: Readonly<{ protectedInput?: boolean }>) {
  const { bills, isLoading, error } = useBills(protectedInput);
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
      <PrintLetterhead
        kicker="Household savings report"
        title="Savings Report"
        lines={[
          `${formatBillMonth(before.billing_month)} → ${formatBillMonth(after.billing_month)} bills`,
          ...(user ? [`Prepared for ${user.first_name} ${user.last_name}`] : []),
          `Made with WattTipid on ${new Date().toLocaleDateString("en-PH", { dateStyle: "long", timeZone: "Asia/Manila" })}`,
        ]}
      />
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 print:hidden">
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold tracking-tight">Savings Report</h1>
          <p className="text-sm text-muted-foreground">
            Compare two saved bills.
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
        <>
          <ReportBody before={before} after={after} />
          <PrintFooterNote>
            Based on the two bills saved in WattTipid. Estimates and splits are calculated from those bills and are
            not a statement from your electricity provider.
          </PrintFooterNote>
        </>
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
  const dailyTone = dailySame ? "neutral" : usedLessPerDay ? "down" : "up";
  const billSame = Math.abs(r.amountChange) < 0.005;
  const billWord = r.amountChange < 0 ? "decrease" : "increase";
  const months = monthTags(before.billing_month, after.billing_month);
  const billNames = billLabels(before.billing_month, after.billing_month);
  const story = billStory(r.displayEffects);

  // Daily use moving against the bill is the comparison's main trap
  const dailyNote =
    r.amountChange < 0 && !usedLessPerDay
      ? "So the lower bill isn't from using less."
      : r.amountChange > 0 && usedLessPerDay
        ? "So the higher bill isn't from using more."
        : null;

  // Only the warnings that make the two bills harder to compare
  const warnings: { title: string; text: string }[] = [];
  if (dailyNote) {
    warnings.push({
      title: usedLessPerDay ? "Daily use went down" : dailySame ? "Daily use didn't fall" : "Daily use went up",
      text: usedLessPerDay ? "The higher bill isn't from using more." : "The lower bill isn't from using less.",
    });
  }
  if (before.provider.trim().toLowerCase() !== after.provider.trim().toLowerCase()) {
    warnings.push({ title: "Different providers", text: `${before.provider} vs ${after.provider}: charges may not compare.` });
  }
  const overlap = sharedDates(before, after);
  if (overlap) {
    warnings.push({ title: "Periods overlap", text: `${overlap} is in both bills.` });
  }

  const steps: WaterfallStep[] = [
    {
      label: "Billing days",
      sub: `${r.before.days} → ${r.after.days} days`,
      value: r.displayEffects.period,
      tone: "neutral",
    },
    {
      label: "Daily use",
      sub: `${r.before.kwhPerDay.toFixed(1)} → ${perDay(r.after.kwhPerDay)}`,
      value: r.displayEffects.dailyUse,
      // Coloured by how daily use moved, not by its effect on the bill
      tone: dailyTone,
    },
    {
      label: "Effective cost",
      sub: `${peso(r.before.rate)} → ${peso(r.after.rate)} /kWh`,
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

  const signed = (value: number) => `${value < 0 ? "−" : "+"}${peso(Math.abs(value))}`;

  // One plain sentence on what moved the bill, without claiming why
  const reason = (key: DriverKey) =>
    key === "period"
      ? `the billing period was ${dayCount(Math.abs(r.after.days - r.before.days))} ${r.after.days < r.before.days ? "shorter" : "longer"}`
      : key === "dailyUse"
        ? `daily use was ${usedLessPerDay ? "lower" : "higher"}`
        : `the effective cost per kWh was ${r.after.rate < r.before.rate ? "lower" : "higher"}`;
  const takeaway = story && (() => {
    const [first, second] = story.drivers;
    const total = signed(r.displayEffects.total);
    const [name, verb] = DRIVER_NAME[first.key];
    return {
      key: first.key,
      headline: `Your bill ${r.amountChange < 0 ? "fell" : "rose"} ${story.kind === "mainly" ? "mainly " : ""}because ${story.drivers.map((d) => reason(d.key)).join(" and ")}.`,
      detail: second
        ? `${name} ${verb} ${signed(first.value)} and ${DRIVER_NAME[second.key][0].toLowerCase()} for ${signed(second.value)}; the bill changed by ${total} in all.`
        : Math.abs(first.value) <= Math.abs(r.displayEffects.total)
          ? `${name} ${verb} ${signed(first.value)} of the ${total} change.`
          : `${name} alone changed it by ${signed(first.value)}; other parts offset some of that.`,
    };
  })();
  const dailyMax = Math.max(r.before.kwhPerDay, r.after.kwhPerDay, 0.01);

  return (
    <div className="space-y-5 print:space-y-3">
      <div className="grid gap-5 lg:grid-cols-[1.55fr_1fr] print:grid-cols-[1.55fr_1fr] print:gap-3">
        {/* WattTipid's darker theme green keeps small text readable; print uses an outline to save ink. */}
        <section
          aria-labelledby="report-headline"
          className="rounded-3xl bg-chart-5 p-6 text-primary-foreground shadow-md sm:p-8 print:break-inside-avoid print:border-2 print:border-primary print:bg-transparent print:p-5 print:text-foreground print:shadow-none"
        >
          <p className={eyebrow}>Bill difference</p>
          <h2 id="report-headline" className="mt-2 text-[2.75rem] font-extrabold leading-none tracking-[-0.035em] tabular-nums sm:text-6xl print:text-5xl">
            <span className="sr-only">{billSame ? "Bill unchanged: " : `Bill ${billWord}d by `}</span>
            {billSame ? peso(0) : signed(r.amountChange)}
          </h2>
          <p className="mt-2.5 text-[15px] tabular-nums print:text-sm">
            {billSame || r.amountChangePercent === null
              ? `Your bill ${billSame ? "stayed the same" : `${billWord}d`}`
              : `Your bill ${billWord}d ${Math.abs(r.amountChangePercent).toFixed(1)}%`}
          </p>
          <div className="mt-5 grid grid-cols-2 items-center gap-x-4 rounded-2xl bg-primary-foreground/10 px-4 py-3.5 tabular-nums sm:grid-cols-[auto_1fr_auto] sm:px-5 print:bg-transparent print:px-0 print:pb-0">
            <BillAmount month={beforeMonth} bill={before} />
            <div aria-hidden className="relative order-last col-span-2 mt-3 h-0.5 bg-primary-foreground/45 sm:order-none sm:col-span-1 sm:mt-0 print:bg-primary/40">
              <span className="absolute -right-0.5 -top-[5px] border-y-[6px] border-l-8 border-y-transparent border-l-primary-foreground/80 print:border-l-primary" />
              {!billSame && (
                <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-primary-foreground px-2.5 py-1 text-[13px] font-bold text-chart-5 print:border print:border-primary print:bg-card print:text-primary">
                  {signed(r.amountChange)}
                </span>
              )}
            </div>
            <BillAmount month={afterMonth} bill={after} alignEnd />
          </div>
        </section>

        <section
          aria-labelledby="report-daily"
          className={cn(
            "flex flex-col justify-center rounded-3xl border p-6 sm:p-7 print:break-inside-avoid print:bg-transparent print:p-5",
            dailyTone === "up" && "border-rose-100 bg-rose-50 dark:border-rose-900/50 dark:bg-rose-950/40",
            dailyTone === "down" && "border-emerald-100 bg-emerald-50 dark:border-emerald-900/50 dark:bg-emerald-950/40",
            dailyTone === "neutral" && "bg-muted/60",
          )}
        >
          <p className={cn("text-xs font-semibold uppercase tracking-wider", DAILY_TEXT[dailyTone])}>Daily electricity use</p>
          <h2 id="report-daily" className="mt-2 text-xl font-bold tracking-tight sm:text-[22px]">
            <span className={cn("block text-5xl font-extrabold tracking-[-0.04em] tabular-nums print:text-4xl", DAILY_TEXT[dailyTone])}>
              {dailyPercent === null
                ? perDay(r.after.kwhPerDay)
                : dailySame
                  ? "0.0%"
                  : `${usedLessPerDay ? "−" : "+"}${Math.abs(dailyPercent).toFixed(1)}%`}
            </span>
            {dailySame ? "Daily use didn't change" : usedLessPerDay ? "Daily use decreased" : "Daily use increased"}
          </h2>
          <dl className="mt-4 space-y-2 text-[13px] tabular-nums">
            {(
              [
                [months[0], r.before.kwhPerDay, "bg-muted-foreground/45"],
                [months[1], r.after.kwhPerDay, DAILY_BAR[dailyTone]],
              ] as const
            ).map(([month, value, bar]) => (
              <div key={month} className="grid grid-cols-[2.5rem_1fr_auto] items-center gap-2.5">
                <dt className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{month}</dt>
                <dd aria-hidden className="h-3 overflow-hidden rounded-full bg-card/90 ring-1 ring-black/5 print:border">
                  <span className={cn("block h-full rounded-full [print-color-adjust:exact]", bar)} style={{ width: `${(value / dailyMax) * 100}%` }} />
                </dd>
                <dd className="font-semibold">{perDay(value)}</dd>
              </div>
            ))}
          </dl>
          <p className={cn("mt-3.5 text-[13px]", dailyNote ? DAILY_TEXT[dailyTone] : "text-muted-foreground")}>
            {dailyNote ?? "Average per day, so bills of different lengths compare fairly."}
          </p>
        </section>
      </div>

      {takeaway && (
        <section
          aria-label="Takeaway"
          className="flex items-start gap-3.5 rounded-2xl border border-primary/20 bg-primary/5 px-5 py-4 sm:px-6 print:break-inside-avoid print:bg-transparent print:py-3"
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-primary text-primary-foreground [print-color-adjust:exact]">
            {takeaway.key === "period" ? (
              <CalendarDays aria-hidden className="size-[18px]" />
            ) : takeaway.key === "dailyUse" ? (
              <Zap aria-hidden className="size-[18px]" />
            ) : (
              <Receipt aria-hidden className="size-[18px]" />
            )}
          </span>
          <p className="text-[17px] font-bold leading-snug tracking-tight sm:text-lg">
            {takeaway.headline}
            <span className="mt-1 block text-[13.5px] font-normal tracking-normal text-muted-foreground tabular-nums">
              {takeaway.detail} Calculated split, not proof of cause.
            </span>
          </p>
        </section>
      )}

      <section
        aria-labelledby="report-breakdown"
        className={cn(panel, "space-y-4 p-5 sm:p-7 print:space-y-2 print:p-4")}
      >
        <div>
          <h2 id="report-breakdown" className="text-xl font-bold tracking-tight sm:text-[21px]">
            From {billNames[0]} to {billNames[1]}
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Each step adds or removes pesos. The steps add up exactly to the bill change.
          </p>
        </div>
        <BillWaterfall
          start={{ label: `${billNames[0]} bill`, sub: shortPeriod(before).replace(/, \d{4}$/, ""), value: before.amount_due_php }}
          steps={steps}
          end={{ label: `${billNames[1]} bill`, sub: shortPeriod(after).replace(/, \d{4}$/, ""), value: after.amount_due_php }}
        />
      </section>

      {warnings.length > 0 && (
        <section
          aria-labelledby="report-warnings"
          className="rounded-2xl border border-amber-500/30 bg-amber-50 px-5 py-4 text-amber-900 sm:px-6 dark:bg-amber-500/10 dark:text-amber-200 print:break-inside-avoid print:bg-transparent print:py-3"
        >
          <h2 id="report-warnings" className="flex items-center gap-2 text-sm font-bold">
            <AlertTriangle aria-hidden className="size-4 text-amber-600" />
            Before you compare
          </h2>
          <ul className="mt-2.5 grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] sm:gap-5 print:grid-cols-3 print:gap-4">
            {warnings.map((w) => (
              <li key={w.title} className="border-l-2 border-amber-500/40 pl-3 text-[13.5px] leading-snug print:text-xs">
                <strong className="block font-bold">{w.title}</strong>
                {w.text}
              </li>
            ))}
          </ul>
        </section>
      )}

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

const eyebrow = "text-xs font-semibold uppercase tracking-wider text-primary-foreground print:text-primary";

const cellClass = "px-4 sm:px-7 py-2.5 align-top print:px-0 print:pr-3 print:py-1";

const DAILY_TEXT = {
  up: "text-rose-800 dark:text-rose-300",
  down: "text-emerald-800 dark:text-emerald-300",
  neutral: "text-foreground",
} as const;

const DAILY_BAR = { up: "bg-rose-500", down: "bg-primary", neutral: "bg-muted-foreground/45" } as const;

const DRIVER_NAME: Record<DriverKey, [string, string]> = {
  period: ["Billing days", "account for"],
  dailyUse: ["Daily use", "accounts for"],
  rate: ["Effective cost per kWh", "accounts for"],
};

const dayCount = (days: number) => `${days} ${days === 1 ? "day" : "days"}`;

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

/** "August" and "September", adding the year when both bills share a month name */
const billLabels = (before: string, after: string): [string, string] => {
  const name = (month: string, withYear: boolean) =>
    new Date(`${month}-01T00:00:00`).toLocaleDateString("en-PH", withYear ? { month: "long", year: "numeric" } : { month: "long" });
  const withYear = before.slice(5) === after.slice(5);
  return [name(before, withYear), name(after, withYear)];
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

function BillAmount({ month, bill, alignEnd }: Readonly<{ month: string; bill: Bill; alignEnd?: boolean }>) {
  return (
    <div className={cn("min-w-0", alignEnd && "text-right")}>
      <p className="text-xs font-semibold uppercase tracking-wider print:text-primary">{month}</p>
      <p className="whitespace-nowrap text-[22px] font-bold tracking-tight print:text-xl">{peso(bill.amount_due_php)}</p>
      <p className="text-[13px]">{dayCount(billDays(bill))}</p>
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
