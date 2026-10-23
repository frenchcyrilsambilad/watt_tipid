"use client";

import { useState } from "react";
import { ArrowDownRight, ArrowUpRight, Inbox, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import { cn } from "@/lib/utils";
import { Bill } from "../types";
import { daysUntil, formatBillDate, formatBillMonth, formatPeriod, peso } from "../utils/format";

const FIELD_LABELS: Record<string, string> = {
  provider: "provider",
  billing_period_start: "period start",
  billing_period_end: "period end",
  kwh: "kWh",
  amount_due_php: "amount",
  due_date: "due date",
};

function Change({ percent, label }: Readonly<{ percent: number | null; label: string }>) {
  if (percent === null) {
    return <span className="text-xs text-muted-foreground">{label}: comparison unavailable</span>;
  }
  if (percent === 0) {
    return <span className="text-xs text-muted-foreground">{label}: no change</span>;
  }
  const up = percent > 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 text-xs font-semibold",
        // Using more electricity or paying more is the "bad" direction
        up ? "text-destructive" : "text-emerald-600 dark:text-emerald-400",
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {label} {up ? "+" : ""}
      {percent}%
    </span>
  );
}

interface BillHistoryProps {
  bills: Bill[];
  onDelete: (id: string) => void;
}

export function BillHistory({ bills, onDelete }: Readonly<BillHistoryProps>) {
  const [deleteTarget, setDeleteTarget] = useState<Bill | null>(null);

  if (bills.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card px-6 py-10 text-center">
        <Inbox className="h-9 w-9 text-muted-foreground/50" />
        <span className="text-sm font-semibold">No bills saved yet</span>
        <span className="text-xs text-muted-foreground">
          Scan your latest bill to start tracking it month by month.
        </span>
      </div>
    );
  }

  return (
    <>
      <ul className="space-y-3">
        {bills.map((bill, index) => {
          const dueIn = daysUntil(bill.due_date);
          const isLatest = index === 0;
          return (
            <li key={bill.id} className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold">{formatBillMonth(bill.billing_month)} bill</h3>
                    <span className="rounded-full bg-muted px-2 py-0.5 text-xxs font-semibold text-muted-foreground">
                      {bill.source === "scanned" ? "Scanned" : "Typed in"}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {bill.provider} · {formatPeriod(bill.billing_period_start, bill.billing_period_end)}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setDeleteTarget(bill)}
                  className="h-8 w-8 p-0 self-end sm:self-start rounded-lg text-muted-foreground hover:text-destructive cursor-pointer"
                  title="Delete bill"
                  aria-label={`Delete ${formatBillMonth(bill.billing_month)} bill`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>

              <dl className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <dt className="text-xs text-muted-foreground">Used</dt>
                  <dd className="text-lg font-bold tabular-nums">{bill.kwh.toLocaleString("en-PH")} kWh</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Amount due</dt>
                  <dd className="text-lg font-bold tabular-nums">{peso(bill.amount_due_php)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Due date</dt>
                  <dd className="text-sm font-semibold">
                    {formatBillDate(bill.due_date)}
                    {isLatest && dueIn >= 0 && dueIn <= 14 && (
                      <span className="block text-xs font-medium text-amber-700 dark:text-amber-300">
                        {dueIn === 0 ? "Due today" : `Due in ${dueIn} day${dueIn === 1 ? "" : "s"}`}
                      </span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Effective rate</dt>
                  <dd className="text-sm font-semibold tabular-nums">
                    {bill.effective_rate_php_kwh ? `${peso(bill.effective_rate_php_kwh)}/kWh` : "—"}
                  </dd>
                </div>
              </dl>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border/60 pt-3">
                {bill.comparison ? (
                  <>
                    <span className="text-xs text-muted-foreground">
                      vs {formatBillMonth(bill.comparison.previous_month)}:
                    </span>
                    <Change percent={bill.comparison.kwh_change_percent} label="kWh" />
                    <Change percent={bill.comparison.amount_change_percent} label="Bill" />
                  </>
                ) : (
                  <span className="text-xs text-muted-foreground">Your first saved bill. Next month you&apos;ll see how it compares.</span>
                )}
                {bill.edited_fields.length > 0 && (
                  <span className="text-xs text-muted-foreground sm:ml-auto">
                    You corrected: {bill.edited_fields.map((f) => FIELD_LABELS[f] ?? f).join(", ")}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <ConfirmationDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete this bill?"
        description={`The ${deleteTarget ? formatBillMonth(deleteTarget.billing_month) : ""} bill will be removed from My Bills. Your dashboard's monthly history for that month stays; edit it from the dashboard if needed.`}
        onConfirm={() => {
          if (deleteTarget) onDelete(deleteTarget.id);
          setDeleteTarget(null);
        }}
        confirmText="Delete"
      />
    </>
  );
}
