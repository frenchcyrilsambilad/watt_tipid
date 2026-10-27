"use client";

import { ReactNode, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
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
  formatBillDate,
  formatBillMonth,
  formatPeriod,
  changeWords,
  peso,
  pesoEffect,
  pricePerKwh,
  useBills,
} from "@/features/bills";
import { cn } from "@/lib/utils";
import { compareBills, sortByMonth } from "../utils/compareBills";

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
    label: `${formatBillMonth(b.billing_month)} · ${peso(b.amount_due_php)}`,
  }));

  return (
    <div className="space-y-6 print:space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border/40 pb-6 print:pb-2">
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold tracking-tight print:text-2xl">Savings Report</h1>
          <p className="text-sm text-muted-foreground">
            Compare two of your saved bills to see what changed and why.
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
  const beforeMonth = formatBillMonth(before.billing_month);
  const afterMonth = formatBillMonth(after.billing_month);
  const saved = r.amountChange < 0;
  const usedLess = r.kwhChange < 0;

  const headline = saved
    ? `You saved ${peso(-r.amountChange)}`
    : r.amountChange > 0
      ? `Your bill went up ${peso(r.amountChange)}`
      : "Your bill stayed the same";

  const reasons: ReactNode[] = [];
  if (r.before.days !== r.after.days) {
    reasons.push(
      <>
        Your {afterMonth} bill covers <strong>{r.after.days} days</strong> and{" "}
        {beforeMonth} covers <strong>{r.before.days} days</strong>. A longer
        period means more kWh even with the same habits, so compare per day:
        you used <strong>{r.before.kwhPerDay.toFixed(1)}</strong> →{" "}
        <strong>{r.after.kwhPerDay.toFixed(1)} kWh a day</strong>.
      </>,
    );
  } else {
    reasons.push(
      <>
        Both bills cover {r.after.days} days, so the totals compare fairly (
        {r.before.kwhPerDay.toFixed(1)} → {r.after.kwhPerDay.toFixed(1)} kWh a
        day).
      </>,
    );
  }
  if (Math.abs(r.after.rate - r.before.rate) >= 0.01) {
    reasons.push(
      <>
        The price per kWh (all charges) went {r.after.rate > r.before.rate ? "up" : "down"}{" "}
        from <strong>{pricePerKwh(r.before.rate)}</strong> to{" "}
        <strong>{pricePerKwh(r.after.rate)}</strong>. The{" "}
        {r.after.rate > r.before.rate ? "higher" : "lower"} price{" "}
        <strong>{pesoEffect(-r.rateEffect)}</strong>, and using{" "}
        {usedLess ? "less" : "more"} electricity{" "}
        <strong>{pesoEffect(-r.usageEffect)}</strong>.
      </>,
    );
    if (usedLess && !saved) {
      reasons.push(
        <>
          You did use less electricity. The higher price per kWh is why the
          bill still went up.
        </>,
      );
    }
  } else {
    reasons.push(
      <>
        The price per kWh (all charges) stayed about the same (
        {pricePerKwh(r.after.rate)}), so the change comes from how much
        electricity you used.
      </>,
    );
  }

  const rows: { label: string; before: string; after: string; change: string }[] = [
    {
      label: "Billing period",
      before: formatPeriod(before.billing_period_start, before.billing_period_end),
      after: formatPeriod(after.billing_period_start, after.billing_period_end),
      change:
        r.after.days === r.before.days
          ? "Same length"
          : `${Math.abs(r.after.days - r.before.days)} ${Math.abs(r.after.days - r.before.days) === 1 ? "day" : "days"} ${r.after.days > r.before.days ? "longer" : "shorter"}`,
    },
    {
      label: "Electricity used",
      before: kwh(before.kwh),
      after: kwh(after.kwh),
      change:
        r.kwhChange === 0
          ? "No change"
          : `${kwh(Math.abs(r.kwhChange))} ${r.kwhChange < 0 ? "less" : "more"}${r.kwhChangePercent === null ? "" : ` (${changeWords(r.kwhChangePercent)})`}`,
    },
    {
      label: "Used per day",
      before: `${r.before.kwhPerDay.toFixed(1)} kWh`,
      after: `${r.after.kwhPerDay.toFixed(1)} kWh`,
      change:
        Math.abs(r.kwhPerDayChange) < 0.05
          ? "No change"
          : `${Math.abs(r.kwhPerDayChange).toFixed(1)} kWh a day ${r.kwhPerDayChange < 0 ? "less" : "more"}`,
    },
    {
      label: "Amount due",
      before: peso(before.amount_due_php),
      after: peso(after.amount_due_php),
      change:
        r.amountChange === 0
          ? "No change"
          : `${peso(Math.abs(r.amountChange))} ${r.amountChange < 0 ? "less" : "more"}${r.amountChangePercent === null ? "" : ` (${changeWords(r.amountChangePercent)})`}`,
    },
    {
      label: "Price per kWh (all charges)",
      before: pricePerKwh(r.before.rate),
      after: pricePerKwh(r.after.rate),
      change:
        Math.abs(r.after.rate - r.before.rate) < 0.005
          ? "No change"
          : `${r.after.rate > r.before.rate ? "up" : "down"} ${peso(Math.abs(r.after.rate - r.before.rate))}`,
    },
    {
      label: "Due date",
      before: formatBillDate(before.due_date),
      after: formatBillDate(after.due_date),
      change: "",
    },
  ];

  return (
    <div className="space-y-6 print:space-y-3">
      <section
        aria-labelledby="report-headline"
        className={cn(
          "rounded-3xl p-6 sm:p-8 border print:p-4 print:break-inside-avoid",
          saved
            ? "bg-emerald-500/10 border-emerald-500/30"
            : "bg-rose-500/5 border-rose-500/25",
        )}
      >
        <p className="text-sm font-semibold text-muted-foreground">
          {beforeMonth} → {afterMonth}
        </p>
        <h2 id="report-headline" className="text-2xl sm:text-3xl font-black tracking-tight mt-1">
          {headline}
        </h2>
        <p className="text-sm sm:text-base text-muted-foreground mt-1">
          {r.kwhChange === 0
            ? `You used the same amount of electricity as in ${beforeMonth}.`
            : `You used ${kwh(Math.abs(r.kwhChange))} ${usedLess ? "less" : "more"}${r.kwhChangePercent === null ? "" : ` (${changeWords(r.kwhChangePercent)})`} than in ${beforeMonth}.`}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5 print:mt-3">
          <Stat
            icon={usedLess ? TrendingDown : TrendingUp}
            label="Reduction in kWh"
            value={usedLess ? kwh(-r.kwhChange) : "None"}
            note={usedLess ? undefined : `Used ${kwh(r.kwhChange)} more`}
            good={usedLess}
          />
          <Stat
            icon={Receipt}
            label="Total savings"
            value={saved ? peso(-r.amountChange) : peso(0)}
            note={saved ? undefined : r.amountChange > 0 ? `Paid ${peso(r.amountChange)} more` : undefined}
            good={saved}
          />
          <Stat
            icon={CalendarDays}
            label="Used per day"
            value={`${r.after.kwhPerDay.toFixed(1)} kWh`}
            note={`Was ${r.before.kwhPerDay.toFixed(1)} kWh`}
            good={r.kwhPerDayChange < 0}
          />
        </div>
      </section>

      <Card className="rounded-2xl shadow-sm print:py-0 print:break-inside-avoid">
        <CardContent className="p-5 sm:p-6 space-y-3 print:p-3 print:space-y-1.5">
          <h2 className="flex items-center gap-2 text-base font-bold">
            <Scale className="size-4" />
            Why it changed
          </h2>
          <ul className="space-y-2 text-sm leading-relaxed list-disc pl-5">
            {reasons.map((reason, i) => (
              <li key={i}>{reason}</li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card className="rounded-2xl shadow-sm overflow-hidden print:py-0 print:gap-0 print:break-inside-avoid">
        <CardContent className="p-0">
          <h2 className="flex items-center gap-2 text-base font-bold px-5 sm:px-6 pt-5">
            <Zap className="size-4" />
            Side by side
          </h2>
          {/* Table on wider screens, stacked rows on phones */}
          <table className="hidden md:table w-full text-sm mt-3">
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th scope="col" className="px-6 py-3 print:px-3 print:py-1.5 font-semibold"><span className="sr-only">Detail</span></th>
                <th scope="col" className="px-6 py-3 print:px-3 print:py-1.5 font-semibold">{beforeMonth}</th>
                <th scope="col" className="px-6 py-3 print:px-3 print:py-1.5 font-semibold">{afterMonth}</th>
                <th scope="col" className="px-6 py-3 print:px-3 print:py-1.5 font-semibold">Change</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((row) => (
                <tr key={row.label}>
                  <th scope="row" className="px-6 py-3 print:px-3 print:py-1.5 text-left font-semibold">{row.label}</th>
                  <td className="px-6 py-3 print:px-3 print:py-1.5">{row.before}</td>
                  <td className="px-6 py-3 print:px-3 print:py-1.5">{row.after}</td>
                  <td className="px-6 py-3 print:px-3 print:py-1.5 font-semibold">{row.change}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <dl className="md:hidden divide-y mt-3">
            {rows.map((row) => (
              <div key={row.label} className="px-5 py-3 space-y-1">
                <dt className="text-sm font-semibold">{row.label}</dt>
                <dd className="text-sm text-muted-foreground">
                  {beforeMonth}: <span className="text-foreground">{row.before}</span>
                </dd>
                <dd className="text-sm text-muted-foreground">
                  {afterMonth}: <span className="text-foreground">{row.after}</span>
                </dd>
                {row.change && (
                  <dd className="text-sm font-semibold">Change: {row.change}</dd>
                )}
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">
        Based on the bills you saved in My Bills. Amounts are what each bill
        says you owe; the price per kWh is the amount divided by the kWh.
      </p>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  note,
  good,
}: Readonly<{
  icon: typeof Zap;
  label: string;
  value: string;
  note?: string;
  good: boolean;
}>) {
  return (
    <div className="rounded-2xl bg-card border p-4 print:p-2.5">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
        <Icon className={cn("size-3.5", good ? "text-emerald-600" : "text-rose-600")} />
        {label}
      </p>
      <p className="text-xl font-black tracking-tight mt-1">{value}</p>
      {note && <p className="text-xs text-muted-foreground">{note}</p>}
    </div>
  );
}

function NotEnoughBills({ count }: Readonly<{ count: number }>) {
  return (
    <div className="space-y-6">
      <div className="space-y-1 border-b border-border/40 pb-6">
        <h1 className="text-3xl font-extrabold tracking-tight">Savings Report</h1>
        <p className="text-sm text-muted-foreground">
          Compare two of your saved bills to see what changed and why.
        </p>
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
            ? "Save two months of VECO bills in My Bills. We'll show how much electricity and money you saved between them."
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
