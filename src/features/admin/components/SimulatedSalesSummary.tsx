import { Report } from "../types/report.types";

const php = (value: unknown) =>
  `₱${(Number(value) || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Plan colours shared with the sales chart, so Standard and Premium read the same everywhere */
export const SALES_SERIES = [
  { key: "standard_sales_php", countKey: "standard_activations", label: "Standard", color: "var(--primary)" },
  { key: "premium_sales_php", countKey: "premium_activations", label: "Premium", color: "#7c3aed" },
  { key: "other_sales_php", countKey: "other_activations", label: "Earlier demo plans", color: "var(--muted-foreground)" },
] as const;

const activationLabel = (count: number) =>
  `${count.toLocaleString("en-PH")} demo ${count === 1 ? "activation" : "activations"}`;

/** Period totals for the simulated sales report: each plan apart, then the total and real income */
export function SimulatedSalesSummary({ report }: Readonly<{ report: Report }>) {
  const { totals } = report;
  const tiles = [
    ...SALES_SERIES.filter((s) => s.key !== "other_sales_php" || Number(totals[s.key]) > 0).map((s) => {
      const count = totals[s.countKey];
      return {
        label: `${s.label} sales`,
        value: php(totals[s.key]),
        note: typeof count === "number" ? activationLabel(count) : "Simulated",
        color: s.color,
      };
    }),
    { label: "Total simulated sales", value: php(totals.simulated_income_php), note: activationLabel(Number(totals.simulated_payments ?? 0)), color: null },
    { label: "Real income", value: php(totals.real_income_php), note: "No payment provider is connected", color: null },
  ];

  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4 print:grid-cols-4" aria-label="Simulated sales for the period">
      {tiles.map((tile) => (
        <div key={tile.label} className="rounded-2xl border bg-card p-4 shadow-xs print:break-inside-avoid print:p-2">
          <dt className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            {tile.color && (
              <span aria-hidden className="size-2.5 rounded-[3px] [print-color-adjust:exact]" style={{ background: tile.color }} />
            )}
            {tile.label}
          </dt>
          <dd className="mt-1 text-2xl font-extrabold tracking-tight tabular-nums print:text-lg">{tile.value}</dd>
          <dd className="mt-0.5 text-xs text-muted-foreground">{tile.note}</dd>
        </div>
      ))}
    </dl>
  );
}
