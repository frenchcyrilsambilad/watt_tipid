import { peso } from "@/features/bills";
import { cn } from "@/lib/utils";

export interface BillChangePart {
  label: string;
  detail: string;
  /** Pesos this part added to (+) or took off (−) the bill */
  value: number;
  /** Coloured by direction (daily use); the rest stay neutral */
  highlight?: boolean;
}

const signedPeso = (value: number) =>
  Math.abs(value) < 0.005 ? peso(0) : `${value < 0 ? "−" : "+"}${peso(Math.abs(value))}`;

/** Diverging bars: left of centre lowered the bill, right raised it */
export function BillChangeChart({ parts, total }: Readonly<{ parts: BillChangePart[]; total: number }>) {
  const max = Math.max(...parts.map((p) => Math.abs(p.value)), Math.abs(total), 0.01);

  return (
    <div className="space-y-3">
      <ul className="space-y-3 print:space-y-1.5">
        {parts.map((part) => (
          <ChartRow key={part.label} {...part} max={max} />
        ))}
      </ul>
      <div className="border-t pt-3 print:pt-1.5">
        <ChartRow label="Bill difference" detail="Sum of the three parts" value={total} max={max} bold />
      </div>
    </div>
  );
}

function ChartRow({
  label,
  detail,
  value,
  max,
  highlight,
  bold,
}: Readonly<BillChangePart & { max: number; bold?: boolean }>) {
  const width = `${(Math.abs(value) / max) * 50}%`;
  const isZero = Math.abs(value) < 0.005;
  const color = bold
    ? "bg-foreground/70"
    : highlight
      ? value < 0
        ? "bg-emerald-500"
        : "bg-rose-500"
      : "bg-slate-400 dark:bg-slate-500";
  const Row = bold ? "div" : "li";

  return (
    <Row className="grid grid-cols-[1fr_auto] sm:grid-cols-[11rem_1fr_7.5rem] items-center gap-x-3 gap-y-1">
      <p className="text-sm leading-tight">
        <span className={cn("block", bold ? "font-bold" : "font-semibold")}>{label}</span>
        <span className="text-xs text-muted-foreground">{detail}</span>
      </p>
      <p className={cn("text-sm tabular-nums text-right sm:order-last", bold && "font-bold")}>
        {signedPeso(value)}
      </p>
      <div aria-hidden className="relative col-span-2 sm:col-span-1 h-3 rounded-full bg-muted print:bg-transparent print:border">
        <span className="absolute left-1/2 -top-1 -bottom-1 w-px bg-foreground/30" />
        {!isZero && (
          <span
            className={cn("absolute inset-y-0 rounded-full [print-color-adjust:exact]", color)}
            style={value < 0 ? { right: "50%", width } : { left: "50%", width }}
          />
        )}
      </div>
    </Row>
  );
}
