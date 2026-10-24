"use client";

import Link from "next/link";
import { ArrowRight, Receipt, TrendingDown, TrendingUp } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  daysUntil,
  formatBillDate,
  formatBillMonth,
  peso,
  useBills,
} from "@/features/bills";

/** The household's most recent saved bill, with the change from the one before */
export function BillSummaryCard() {
  const { bills, isLoading, error } = useBills();
  const latest = bills[0];

  if (isLoading) {
    return <Skeleton className="h-full min-h-48 rounded-2xl" />;
  }

  return (
    <Card className="rounded-2xl shadow-sm h-full">
      <CardContent className="p-5 sm:p-6 flex flex-col gap-4 h-full">
        <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
          <Receipt className="size-4" />
          Your latest bill
        </div>

        {error ? (
          <p role="alert" className="text-sm text-muted-foreground">
            We couldn&apos;t load your bills right now. Refresh the page to try
            again.
          </p>
        ) : !latest ? (
          <div className="flex flex-col gap-3 flex-1 justify-between">
            <p className="text-sm text-muted-foreground leading-relaxed">
              No bill saved yet. Add your latest VECO bill to see what you
              really paid next to our estimate.
            </p>
            <Link href="/bills" className="self-start">
              <Button className="rounded-xl gap-2">
                Add my bill
                <ArrowRight className="size-4" />
              </Button>
            </Link>
          </div>
        ) : (
          <>
            <div>
              <p className="text-sm font-medium text-foreground">
                {formatBillMonth(latest.billing_month)}
              </p>
              <p className="text-3xl sm:text-4xl font-black tracking-tight">
                {peso(latest.amount_due_php)}
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                {latest.kwh.toLocaleString("en-PH")} kWh · due{" "}
                {formatBillDate(latest.due_date)}
                <DueSoon dueDate={latest.due_date} />
              </p>
            </div>

            {latest.comparison && (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-muted-foreground">
                  vs {formatBillMonth(latest.comparison.previous_month)}:
                </span>
                <ChangeChip
                  label="kWh"
                  percent={latest.comparison.kwh_change_percent}
                />
                <ChangeChip
                  label="Bill"
                  percent={latest.comparison.amount_change_percent}
                />
              </div>
            )}

            <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold">
              {bills.length >= 2 && (
                <Link href="/report" className="text-primary hover:underline">
                  See savings report
                </Link>
              )}
              <Link href="/bills" className="text-primary hover:underline">
                {bills.length >= 2 ? "All bills" : "Add another bill"}
              </Link>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function DueSoon({ dueDate }: Readonly<{ dueDate: string }>) {
  const days = daysUntil(dueDate);
  if (days < 0 || days > 7) return null;
  return (
    <span className="ml-2 rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
      {days === 0 ? "today" : `in ${days} ${days === 1 ? "day" : "days"}`}
    </span>
  );
}

function ChangeChip({
  label,
  percent,
}: Readonly<{ label: string; percent: number | null }>) {
  if (percent === null) return null;
  const isUp = percent > 0;
  const Icon = isUp ? TrendingUp : TrendingDown;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold",
        isUp
          ? "bg-rose-500/10 text-rose-700 dark:text-rose-300"
          : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
      )}
    >
      <Icon className="size-3.5" />
      {label} {isUp ? "+" : ""}
      {percent.toFixed(1)}%
    </span>
  );
}
