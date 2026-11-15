"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatMonth } from "@/shared/utils/date";
import { Report, ReportType } from "../types/report.types";
import { formatReportValue } from "./ReportTable";
import { SALES_SERIES } from "./SimulatedSalesSummary";

/** The one measure each report charts, by its first column */
const CHART_MEASURE: Record<ReportType, string> = {
  energy: "total_kwh",
  users: "new_households",
  appliances: "monthly_kwh",
  savings: "tips_generated",
  subscriptions: "households",
  subscription_income: "simulated_income_php",
};

export function ReportChart({ report }: Readonly<{ report: Report }>) {
  const xColumn = report.columns[0];
  const measure = report.columns.find((c) => c.key === CHART_MEASURE[report.type]);
  if (!measure || report.rows.length === 0) return null;

  const isSales = report.type === "subscription_income";
  if (isSales && report.totals.simulated_payments === 0) {
    return <p className="rounded-xl border border-dashed p-5 text-sm text-muted-foreground">No paid demo activations match these filters.</p>;
  }

  const data = report.rows.map((row) => ({
    label:
      xColumn.kind === "month" ? formatMonth(String(row[xColumn.key])) : String(row[xColumn.key]),
    value: Number(row[measure.key]) || 0,
    ...Object.fromEntries(SALES_SERIES.map((s) => [s.key, Number(row[s.key]) || 0])),
  }));
  // Simulated sales stack each plan so Standard and Premium stay apart
  const series = isSales
    ? SALES_SERIES.filter((s) => s.key !== "other_sales_php" || report.rows.some((row) => Number(row[s.key]) > 0))
    : null;

  return (
    <figure className="rounded-2xl border border-border bg-card p-5 shadow-xs">
      <figcaption className="mb-4 text-xs font-bold uppercase tracking-wider text-muted-foreground">
        {measure.label}
        {series && (
          <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-medium normal-case tracking-normal">
            {series.map((s) => (
              <span key={s.key} className="inline-flex items-center gap-1.5">
                <span aria-hidden className="size-2.5 rounded-[3px]" style={{ background: s.color }} />
                {s.label}
              </span>
            ))}
          </span>
        )}
      </figcaption>
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={48}
              allowDecimals={measure.kind !== "integer"}
              tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
            />
            <Tooltip
              cursor={{ fill: "var(--muted)", opacity: 0.5 }}
              formatter={(value, name) => [
                formatReportValue(measure, Number(value)),
                series?.find((s) => s.key === name)?.label ?? measure.label,
              ]}
              contentStyle={{
                background: "var(--popover)",
                border: "1px solid var(--border)",
                borderRadius: 12,
                fontSize: 12,
              }}
            />
            {series ? (
              series.map((s, i) => (
                <Bar
                  key={s.key}
                  dataKey={s.key}
                  stackId="sales"
                  fill={s.color}
                  radius={i === series.length - 1 ? [6, 6, 0, 0] : [0, 0, 0, 0]}
                  maxBarSize={48}
                />
              ))
            ) : (
              <Bar dataKey="value" fill="var(--primary)" radius={[6, 6, 0, 0]} maxBarSize={48} />
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}
