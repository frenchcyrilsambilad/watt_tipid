import type { Report } from "../types/report.types";
import { formatReportValue } from "./ReportTable";

const METRICS = [
  { key: "simulated_income_php", label: "Simulated sales" },
  { key: "simulated_payments", label: "Paid demo activations" },
  { key: "real_income_php", label: "Real payments received" },
] as const;

const PLANS = [
  { code: "standard", name: "Standard" },
  { code: "premium", name: "Premium" },
  { code: "other", name: "Earlier demo plans" },
] as const;

export function SubscriptionSalesSummary({ report }: Readonly<{ report: Report }>) {
  const columns = new Map(report.columns.map((column) => [column.key, column]));
  const total = (key: string) => {
    const column = columns.get(key);
    return column ? formatReportValue(column, report.totals[key]) : "—";
  };
  const plans = PLANS.filter(({ code }) =>
    columns.has(`${code}_sales_php`) && (code !== "other" || Number(report.totals.other_sales_php) > 0),
  );

  return (
    <section aria-label="Sales summary" className="space-y-4 print:break-inside-avoid">
      <dl className="grid gap-3 sm:grid-cols-3 print:grid-cols-3">
        {METRICS.map(({ key, label }) => (
          <div key={key} className="rounded-xl border bg-card p-4 print:p-2.5">
            <dt className="text-sm font-medium text-muted-foreground print:text-black">{label}</dt>
            <dd className="mt-1 text-2xl font-bold tabular-nums print:text-xl">{total(key)}</dd>
          </div>
        ))}
      </dl>
      {plans.length > 0 && (
        <section aria-labelledby="sales-by-plan" className="rounded-xl border bg-card p-4 print:p-2.5">
          <h3 id="sales-by-plan" className="mb-2 font-semibold">Sales by plan</h3>
          <dl className="grid gap-x-5 gap-y-3 sm:grid-cols-2 print:grid-cols-3">
            {plans.map(({ code, name }) => {
              const countKey = `${code}_activations`;
              const count = report.totals[countKey];
              return (
                <div key={code} className="flex flex-wrap items-baseline justify-between gap-x-3 border-l-2 border-primary/30 pl-3">
                  <dt className="text-sm">
                    <span className="block font-semibold">{name}</span>
                    {typeof count === "number" && (
                      <span className="text-muted-foreground print:text-black">
                        {total(countKey)} {count === 1 ? "activation" : "activations"}
                      </span>
                    )}
                  </dt>
                  <dd className="font-bold tabular-nums">{total(`${code}_sales_php`)}</dd>
                </div>
              );
            })}
          </dl>
        </section>
      )}
    </section>
  );
}
