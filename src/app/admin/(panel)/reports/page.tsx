"use client";

import { FormEvent, useState } from "react";
import { Download, FileBarChart, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FormError } from "@/shared/ui/FormError";
import { FormInput } from "@/shared/ui/FormInput";
import { FormSelect } from "@/shared/ui/FormSelect";
import { formatMonthWithYear, getLocalYearMonth } from "@/shared/utils/date";
import { SubscriptionSalesSummary } from "@/features/admin/components/SubscriptionSalesSummary";
import {
  ReportChart,
  ReportRequest,
  ReportTable,
  ReportType,
  toFormErrorText,
  useReport,
  useReportOptions,
} from "@/features/admin";

const monthsAgo = (count: number) => {
  const date = new Date();
  date.setDate(1);
  date.setMonth(date.getMonth() - count);
  return getLocalYearMonth(date);
};

const DEFAULT_REQUEST: ReportRequest = {
  type: "energy",
  fromMonth: monthsAgo(5),
  toMonth: getLocalYearMonth(),
  location: "",
};

export default function AdminReportsPage() {
  const {
    options,
    isLoading: isLoadingOptions,
    error: optionsError,
    refetch: refetchOptions,
  } = useReportOptions();
  const [draft, setDraft] = useState<ReportRequest>(DEFAULT_REQUEST);
  // The report on screen always reflects the last generated filters
  const [submitted, setSubmitted] = useState<ReportRequest>(DEFAULT_REQUEST);
  const { report, isLoading, error, exportCsv, isExporting } = useReport(submitted);

  const draftInfo = options?.reports.find((r) => r.type === draft.type);
  const usesPeriod = draftInfo?.uses_period ?? true;
  const periodError =
    usesPeriod && draft.fromMonth && draft.toMonth && draft.fromMonth > draft.toMonth
      ? "The start month must be on or before the end month"
      : null;

  const handleGenerate = (event: FormEvent) => {
    event.preventDefault();
    if (periodError || !draft.fromMonth || !draft.toMonth) return;
    setSubmitted({ ...draft });
  };

  const describeFilters = () => {
    if (!report) return "";
    const period =
      report.from_month && report.to_month
        ? `${formatMonthWithYear(report.from_month)} – ${formatMonthWithYear(report.to_month)}`
        : "Current snapshot";
    return `${period} · ${report.location ?? "All locations"}`;
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <p className="hidden print:block text-sm font-semibold">WattTipid · Admin report</p>
      <div className="flex flex-col gap-1 border-b border-border/40 pb-6" data-print-hidden>
        <h1 className="text-3xl font-extrabold tracking-tight">Reports</h1>
        <p className="text-sm text-muted-foreground">
          Generate household energy, account, appliance, saving tip and demo subscription reports.
        </p>
      </div>

      <form
        data-print-hidden
        onSubmit={handleGenerate}
        className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4"
        aria-label="Report filters"
      >
        {optionsError && (
          <div
            role="alert"
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm"
          >
            <span>Couldn&apos;t load the report types and locations. Check your connection and try again.</span>
            <Button type="button" variant="outline" size="sm" onClick={() => refetchOptions()} className="rounded-lg shrink-0">
              Try again
            </Button>
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
          <FormSelect
            id="report-type"
            label="Report"
            options={(options?.reports ?? []).map((r) => ({ value: r.type, label: r.title }))}
            value={draft.type}
            isLoading={isLoadingOptions}
            onChange={(e) => setDraft({ ...draft, type: e.target.value as ReportType })}
          />
          <FormInput
            id="report-from"
            type="month"
            label="From"
            value={draft.fromMonth}
            disabled={!usesPeriod}
            onChange={(e) => setDraft({ ...draft, fromMonth: e.target.value })}
          />
          <FormInput
            id="report-to"
            type="month"
            label="To"
            value={draft.toMonth}
            disabled={!usesPeriod}
            error={periodError ?? undefined}
            onChange={(e) => setDraft({ ...draft, toMonth: e.target.value })}
          />
          <FormSelect
            id="report-location"
            label="Barangay / City"
            placeholder="All locations"
            options={[
              { value: "all", label: "All locations" },
              ...(options?.locations ?? []).map((l) => ({ value: l, label: l })),
            ]}
            value={draft.location || "all"}
            onChange={(e) =>
              setDraft({ ...draft, location: e.target.value === "all" ? "" : e.target.value })
            }
          />
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            {draftInfo?.description ?? ""}
            {usesPeriod && options ? ` Up to ${options.max_months} months at a time.` : ""}
          </p>
          <Button
            type="submit"
            disabled={Boolean(periodError) || isLoading}
            className="shrink-0 font-semibold gap-2 rounded-xl"
          >
            <FileBarChart className="h-4 w-4" />
            {isLoading ? "Generating..." : "Generate report"}
          </Button>
        </div>
      </form>

      <FormError message={toFormErrorText(error)} />

      {isLoading && !report ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : (
        report && (
          <section className="space-y-4" aria-labelledby="report-title">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="min-w-0">
                <h2 id="report-title" className="text-xl font-bold tracking-tight">
                  {report.title}
                </h2>
                <p className="text-sm text-muted-foreground">{describeFilters()}</p>
                <p className="text-xs text-muted-foreground">
                  Generated{" "}
                  {new Date(report.generated_at).toLocaleString("en-PH", {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: "Asia/Manila",
                  })}
                  {" Manila time"}
                </p>
              </div>
              <div data-print-hidden className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => window.print()} className="gap-2 rounded-xl"><Printer className="h-4 w-4" />Print or save as PDF</Button>
              <Button
                variant="outline"
                onClick={() => exportCsv(submitted)}
                disabled={isExporting || report.rows.length === 0}
                className="shrink-0 self-start sm:self-auto gap-2 rounded-xl font-semibold"
              >
                <Download className="h-4 w-4" />
                {isExporting ? "Exporting..." : "Export CSV"}
              </Button>
              </div>
            </div>
            <p className="text-sm">{report.description}</p>
            {(report.type === "subscriptions" || report.type === "subscription_income") && (
              <p className="rounded-lg border border-sky-500/25 bg-sky-500/10 px-3 py-2 text-sm font-semibold text-sky-900 dark:text-sky-100 print:border-black print:bg-transparent print:text-black">
                Capstone demonstration. All subscription sales figures are simulated.
              </p>
            )}
            {report.type === "subscription_income" && <SubscriptionSalesSummary report={report} />}
            <div data-print-hidden><ReportChart report={report} /></div>
            {report.type === "subscription_income" && <h3 className="text-base font-semibold">Monthly sales details</h3>}
            <ReportTable report={report} />
            <p className="text-xs text-muted-foreground">
              The CSV export has these exact columns, rows and totals.
            </p>
          </section>
        )
      )}
    </div>
  );
}
