"use client";

import { cn } from "@/lib/utils";
import { formatMonthWithYear } from "@/shared/utils/date";
import { Report, ReportColumn, ReportValue } from "../types/report.types";

/** Formats a value for screen; the CSV export carries the same unformatted number */
export const formatReportValue = (column: ReportColumn, value: ReportValue | undefined) => {
  if (value === undefined || value === null) return "—";
  if (typeof value === "string") {
    return column.kind === "month" && /^\d{4}-\d{2}$/.test(value)
      ? formatMonthWithYear(value)
      : value;
  }
  switch (column.kind) {
    case "currency":
      return `₱${value.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    case "percent":
      return `${value.toLocaleString("en-PH", { maximumFractionDigits: 2 })}%`;
    case "integer":
      return value.toLocaleString("en-PH");
    default:
      return value.toLocaleString("en-PH", { maximumFractionDigits: 2 });
  }
};

const isNumeric = (column: ReportColumn) =>
  column.kind !== "month" && column.kind !== "text";

export function ReportTable({ report }: Readonly<{ report: Report }>) {
  if (report.rows.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card px-6 py-10 text-center text-sm text-muted-foreground">
        No records match these filters.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border shadow-xs bg-card print:overflow-visible print:rounded-none print:text-black">
      <div className="overflow-x-auto print:overflow-visible">
        <table data-report-table className="w-full text-left border-collapse text-sm print:text-[9pt] [&_th]:print:min-w-0 [&_th]:print:p-1 [&_td]:print:p-1 [&_td]:print:whitespace-normal [&_tr]:print:break-inside-avoid">
          <thead>
            <tr className="border-b text-xs uppercase tracking-wider text-muted-foreground/70 bg-muted/30 print:text-black print:tracking-normal">
              {report.columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={cn(
                    "px-5 py-3 font-semibold align-bottom min-w-24",
                    isNumeric(column) && "text-right",
                  )}
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/50">
            {report.rows.map((row, index) => (
              <tr key={index} className="hover:bg-muted/40">
                {report.columns.map((column, columnIndex) => (
                  <td
                    key={column.key}
                    className={cn(
                      "px-5 py-3 whitespace-nowrap",
                      isNumeric(column) && "text-right tabular-nums",
                      // Keep the row label (e.g. "September 2026") on one printed line
                      columnIndex === 0 && "font-semibold print:whitespace-nowrap",
                    )}
                  >
                    {formatReportValue(column, row[column.key])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-primary bg-primary/10 font-bold">
              {report.columns.map((column) => (
                <td
                  key={column.key}
                  className={cn(
                    "px-5 py-3 whitespace-nowrap",
                    isNumeric(column) && "text-right tabular-nums",
                  )}
                >
                  {formatReportValue(column, report.totals[column.key])}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
