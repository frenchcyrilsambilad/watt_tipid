"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatMonth, formatMonthWithYear } from "@/shared/utils/date";
import { Report, ReportType } from "../types/report.types";
import { formatReportValue } from "./ReportTable";

/** The one measure each report charts, by its first column */
const CHART_MEASURE: Record<ReportType, string> = {
  energy: "total_kwh",
  users: "new_households",
  appliances: "monthly_kwh",
  savings: "tips_generated",
  subscriptions: "households",
  subscription_income: "simulated_income_php",
};

const SALES_SERIES = [
  { key: "standard_sales_php", label: "Standard", fill: "var(--chart-4)" },
  { key: "premium_sales_php", label: "Premium", fill: "var(--chart-2)" },
  { key: "other_sales_php", label: "Earlier demo plans", fill: "var(--muted-foreground)" },
] as const;

export function ReportChart({ report }: Readonly<{ report: Report }>) {
  const xColumn = report.columns[0];
  const measure = report.columns.find((c) => c.key === CHART_MEASURE[report.type]);
  if (!measure || report.rows.length === 0) return null;

  const isSales = report.type === "subscription_income";
  if (isSales && report.totals.simulated_payments === 0) {
    return <p className="rounded-xl border border-dashed p-5 text-sm text-muted-foreground">No paid demo activations match these filters.</p>;
  }
  const plans = isSales ? SALES_SERIES.filter(({ key }) =>
    report.columns.some((column) => column.key === key) && (key !== "other_sales_php" || Number(report.totals[key]) > 0),
  ) : [];
  const series = plans.length > 0 ? plans : [{ key: measure.key, label: measure.label, fill: "var(--primary)" }];
  const formatPeriod = isSales ? formatMonthWithYear : formatMonth;
  const data = report.rows.map((row) => ({
    label:
      xColumn.kind === "month" ? formatPeriod(String(row[xColumn.key])) : String(row[xColumn.key]),
    ...Object.fromEntries(series.map(({ key }) => [key, Number(row[key]) || 0])),
  }));

  return (
    <figure className="rounded-2xl border border-border bg-card p-5 shadow-xs">
      <figcaption className="mb-4 text-xs font-bold uppercase tracking-wider text-muted-foreground">
        {isSales ? "Simulated sales by month" : measure.label}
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
              formatter={(value, name) => [formatReportValue(measure, Number(value)), name]}
              contentStyle={{
                background: "var(--popover)",
                border: "1px solid var(--border)",
                borderRadius: 12,
                fontSize: 12,
              }}
            />
            {plans.length > 0 && <Legend />}
            {series.map(({ key, label, fill }) => (
              <Bar key={key} dataKey={key} name={label} fill={fill} radius={[6, 6, 0, 0]} maxBarSize={48} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}
