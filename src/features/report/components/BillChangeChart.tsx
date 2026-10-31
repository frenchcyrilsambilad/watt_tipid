import { ArrowRight } from "lucide-react";
import { peso } from "@/features/bills";
import { cn } from "@/lib/utils";

export type BarTone = "neutral" | "up" | "down";

export interface BillChangePart {
  label: string;
  before: string;
  after: string;
  /** Pesos this part added to (+) or took off (−) the bill */
  value: number;
  tone: BarTone;
}

const BAR: Record<BarTone | "total", string> = {
  neutral: "bg-[#a9b8b0] dark:bg-slate-500",
  up: "bg-[#e5735f]",
  down: "bg-[#1f9d6b]",
  total: "bg-[#0f3b2c] dark:bg-emerald-200",
};

// Phone: name and value, then before → after, then the bar.
// Wider screens and print: name over before → after | bar | value.
const ROW = "grid grid-cols-[1fr_auto] sm:grid-cols-[14rem_1fr_7.5rem] items-center gap-x-4 gap-y-1.5";

const signedPeso = (value: number) =>
  Math.abs(value) < 0.005 ? peso(0) : `${value < 0 ? "−" : "+"}${peso(Math.abs(value))}`;

/** Diverging bars: left of ₱0 lowered the bill, right raised it */
export function BillChangeChart({
  parts,
  total,
  months,
}: Readonly<{
  parts: BillChangePart[];
  total: Omit<BillChangePart, "tone">;
  months: [string, string];
}>) {
  const max = Math.max(...parts.map((p) => Math.abs(p.value)), Math.abs(total.value), 0.01);
  const daily = parts.find((p) => p.tone !== "neutral");

  return (
    <div className="space-y-2 print:space-y-1">
      <div aria-hidden className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <Swatch tone="neutral" label="Billing days & cost" />
        {daily && <Swatch tone={daily.tone} label="Daily use" />}
        <Swatch tone="total" label="Bill change" />
      </div>
      <div aria-hidden className={cn(ROW, "pt-2 text-xs text-muted-foreground")}>
        <p className="relative col-span-2 flex justify-between sm:col-span-1 sm:col-start-2">
          <span>← Lowered the bill</span>
          <span className="absolute left-1/2 -translate-x-1/2 font-semibold text-foreground">₱0</span>
          <span>Raised the bill →</span>
        </p>
      </div>
      <ul className="divide-y border-t">
        {parts.map((part) => (
          <li key={part.label}>
            <ChartRow {...part} max={max} months={months} />
          </li>
        ))}
      </ul>
      <div className="border-t-2 border-foreground">
        <ChartRow {...total} tone="neutral" max={max} months={months} isTotal />
      </div>
    </div>
  );
}

function ChartRow({
  label,
  before,
  after,
  value,
  tone,
  max,
  months,
  isTotal,
}: Readonly<BillChangePart & { max: number; months: [string, string]; isTotal?: boolean }>) {
  const width = `${Math.max((Math.abs(value) / max) * 50, 1)}%`;

  return (
    <div className={cn(ROW, "py-3 print:py-1.5", isTotal && "pt-4 print:pt-2")}>
      <p className={cn("col-start-1 row-start-1 font-semibold", isTotal ? "text-base sm:text-[17px]" : "text-[15px]")}>
        {label}
      </p>
      <p
        className={cn(
          "col-start-2 row-start-1 text-right font-bold tabular-nums sm:col-start-3 sm:row-span-2",
          isTotal ? "text-xl sm:text-[21px]" : "text-lg",
        )}
      >
        {signedPeso(value)}
      </p>
      <p className="col-span-2 row-start-2 flex items-center gap-1.5 whitespace-nowrap text-[13px] tabular-nums sm:col-span-1 sm:col-start-1">
        <MonthTag>{months[0]}</MonthTag>
        {before}
        <ArrowRight aria-label="to" className="size-3.5 text-muted-foreground" />
        <MonthTag>{months[1]}</MonthTag>
        {after}
      </p>
      <div
        aria-hidden
        className="relative col-span-2 row-start-3 mt-1 h-4 rounded-full bg-[#f0f4f1] dark:bg-muted sm:col-span-1 sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:mt-0 sm:h-[18px] print:h-3 print:border print:bg-transparent"
      >
        <span className="absolute left-1/2 -top-1.5 -bottom-1.5 w-0.5 -translate-x-1/2 rounded bg-[#b8c4bd]" />
        {Math.abs(value) >= 0.005 && (
          <span
            className={cn("absolute inset-y-0 rounded-full [print-color-adjust:exact]", BAR[isTotal ? "total" : tone])}
            style={value < 0 ? { right: "50%", width } : { left: "50%", width }}
          />
        )}
      </div>
    </div>
  );
}

function MonthTag({ children }: Readonly<{ children: string }>) {
  return (
    <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{children}</span>
  );
}

function Swatch({ tone, label }: Readonly<{ tone: BarTone | "total"; label: string }>) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cn("size-2.5 rounded-[3px] [print-color-adjust:exact]", BAR[tone])} />
      {label}
    </span>
  );
}
