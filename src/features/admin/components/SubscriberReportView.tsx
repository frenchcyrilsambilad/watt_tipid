"use client";

import { FlaskConical, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SubscriberReport, SubscriberStatus } from "../types/report.types";
import { ReportPrintHeader, formatManilaDateTime } from "./ReportPrintHeader";

export const formatCentavosPhp = (centavos: number) =>
  `₱${(centavos / 100).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** "2026-11-01" -> "Nov 1, 2026" without shifting the calendar date across time zones */
export const formatIsoDate = (value: string) => {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-PH", {
    month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
  });
};

const paidOn = (iso: string) =>
  new Date(/(Z|[+-]\d{2}:?\d{2})$/.test(iso) ? iso : `${iso}Z`).toLocaleDateString("en-PH", {
    month: "short", day: "numeric", year: "numeric", timeZone: "Asia/Manila",
  });

export const SUBSCRIBER_STATUS_LABELS: Record<SubscriberStatus, string> = {
  active: "Active",
  expired: "Expired",
  changed_plan: "Changed plan",
  suspended: "Suspended",
  closed: "Account closed",
};

export const describeSubscriberFilters = (report: Pick<SubscriberReport, "from_date" | "to_date" | "plan" | "mode">) =>
  [
    report.from_date === report.to_date
      ? formatIsoDate(report.from_date)
      : `${formatIsoDate(report.from_date)} – ${formatIsoDate(report.to_date)}`,
    report.plan ? `${report.plan === "premium" ? "Premium" : "Standard"} only` : "Standard and Premium",
    report.mode === "test" ? "Test payments" : "Live payments",
  ].join(" · ");

/** Confirmed subscribers, their PayMongo payment references and the period's totals */
export function SubscriberReportView({ report }: Readonly<{ report: SubscriberReport }>) {
  const period = describeSubscriberFilters(report);
  const months = report.rows.reduce((sum, row) => sum + row.months_paid, 0);
  const amount = report.rows.reduce((sum, row) => sum + row.amount_paid_centavos, 0);
  const payments = report.rows.reduce((sum, row) => sum + row.payments.length, 0);
  const isTest = report.mode === "test";
  const tiles = [
    {
      label: "Subscribers",
      value: report.subscriber_count.toLocaleString("en-PH"),
      note: `${report.counts_by_plan.standard ?? 0} Standard · ${report.counts_by_plan.premium ?? 0} Premium`,
    },
    // Live reports never include test amounts, so the tile only appears for test mode
    ...(isTest
      ? [{
        label: "Test payments",
        value: formatCentavosPhp(report.test_volume_centavos),
        note: "PayMongo test mode, not revenue",
      }]
      : []),
    {
      label: "Live revenue",
      value: formatCentavosPhp(report.revenue_centavos),
      note: isTest ? "Only live payments count as revenue" : "Confirmed live PayMongo payments",
    },
  ];

  return (
    <section className="space-y-4" aria-labelledby="subscriber-report-title">
      <ReportPrintHeader title={report.title} period={period} generatedAt={report.generated_at} />

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3" data-print-hidden>
        <div className="min-w-0">
          <h2 id="subscriber-report-title" className="text-xl font-bold tracking-tight">{report.title}</h2>
          <p className="text-sm text-muted-foreground">{period}</p>
          <p className="text-xs text-muted-foreground">Generated {formatManilaDateTime(report.generated_at)} Manila time</p>
        </div>
        <Button variant="outline" onClick={() => window.print()} className="gap-2 rounded-xl self-start sm:self-auto">
          <Printer className="h-4 w-4" />
          Print or save as PDF
        </Button>
      </div>

      {isTest && (
        <p className="flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm font-semibold text-amber-950 dark:text-amber-50 print:border-black print:bg-transparent print:text-black">
          <FlaskConical className="size-4 shrink-0" aria-hidden />
          PayMongo test mode. These are test payments, not revenue.
        </p>
      )}

      <dl className={cn("grid grid-cols-1 gap-3", isTest ? "sm:grid-cols-3 print:grid-cols-3" : "sm:grid-cols-2 print:grid-cols-2")} aria-label="Totals for the period">
        {tiles.map((tile) => (
          <div key={tile.label} className="rounded-2xl border bg-card p-4 shadow-xs print:break-inside-avoid print:p-2 print:shadow-none">
            <dt className="text-sm font-medium text-muted-foreground print:text-black">{tile.label}</dt>
            <dd className="mt-1 text-2xl font-extrabold tracking-tight tabular-nums print:text-lg">{tile.value}</dd>
            <dd className="mt-0.5 text-xs text-muted-foreground print:text-neutral-700">{tile.note}</dd>
          </div>
        ))}
      </dl>

      {report.rows.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card px-6 py-10 text-center text-sm text-muted-foreground">
          No confirmed payments match these filters.
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border shadow-xs bg-card print:overflow-visible print:rounded-none print:border-0 print:shadow-none print:text-black">
          <div className="overflow-x-auto print:overflow-visible">
            <table data-report-table className="w-full text-left border-collapse text-sm print:text-[8.5pt]">
              <caption className="sr-only">Subscribers with confirmed payments, {period}</caption>
              <thead>
                <tr className="border-b text-xs uppercase tracking-wider text-muted-foreground/80 bg-muted/30 print:text-black print:tracking-normal">
                  {["Subscriber", "Plan", "Status", "Months paid", "Amount paid", "PayMongo payments"].map((label, index) => (
                    <th
                      key={label}
                      scope="col"
                      className={cn(
                        "px-4 py-3 font-semibold align-bottom print:px-1.5 print:py-1",
                        (index === 3 || index === 4) && "text-right",
                      )}
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {report.rows.map((row) => (
                  <tr key={row.user_id} className="align-top hover:bg-muted/40">
                    <th scope="row" className="px-4 py-3 font-semibold print:px-1.5 print:py-1">
                      {row.subscriber_name || "Unnamed household"}
                    </th>
                    <td className="px-4 py-3 whitespace-nowrap print:px-1.5 print:py-1">{row.plan_name}</td>
                    <td className="px-4 py-3 whitespace-nowrap print:px-1.5 print:py-1">{SUBSCRIBER_STATUS_LABELS[row.status]}</td>
                    <td className="px-4 py-3 text-right tabular-nums print:px-1.5 print:py-1">{row.months_paid}</td>
                    <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap print:px-1.5 print:py-1">
                      {formatCentavosPhp(row.amount_paid_centavos)}
                    </td>
                    <td className="px-4 py-3 print:px-1.5 print:py-1">
                      <ul className="space-y-0.5 text-xs print:text-[7.5pt]">
                        {row.payments.map((payment) => (
                          <li key={payment.provider_payment_id} className="flex flex-col">
                            <span className="font-mono break-all">{payment.provider_payment_id}</span>
                            <span className="text-muted-foreground print:text-neutral-700 whitespace-nowrap">
                              {paidOn(payment.paid_at)} · {formatCentavosPhp(payment.amount_centavos)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-primary bg-primary/10 font-bold">
                  <th scope="row" className="px-4 py-3 print:px-1.5 print:py-1">Total</th>
                  <td className="px-4 py-3 print:px-1.5 print:py-1" colSpan={2}>
                    {report.subscriber_count.toLocaleString("en-PH")} {report.subscriber_count === 1 ? "subscriber" : "subscribers"}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums print:px-1.5 print:py-1">{months}</td>
                  <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap print:px-1.5 print:py-1">{formatCentavosPhp(amount)}</td>
                  <td className="px-4 py-3 text-xs print:px-1.5 print:py-1">
                    {payments} confirmed {payments === 1 ? "payment" : "payments"}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      <p className="text-xs text-muted-foreground print:text-neutral-700">
        Each subscriber is counted once, under the plan of their latest payment in this period. Dates are in Philippine time.
      </p>
    </section>
  );
}
