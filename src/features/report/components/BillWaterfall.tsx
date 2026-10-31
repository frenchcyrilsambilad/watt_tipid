import { Scissors } from "lucide-react";
import { peso } from "@/features/bills";
import { cn } from "@/lib/utils";
import { waterfallScale } from "../utils/reportStory";

export type StepTone = "neutral" | "up" | "down";

export interface WaterfallBill {
  label: string;
  sub: string;
  value: number;
}

export interface WaterfallStep extends WaterfallBill {
  /** Pesos this step added to (+) or took off (−) the bill */
  value: number;
  tone: StepTone;
}

const BAR: Record<StepTone | "bill", string> = {
  bill: "bg-foreground/70",
  neutral: "bg-muted-foreground/45",
  up: "bg-rose-500",
  down: "bg-primary",
};

const VALUE: Record<StepTone | "bill", string> = {
  bill: "",
  neutral: "",
  up: "text-rose-800 dark:text-rose-300",
  down: "text-primary dark:text-emerald-300",
};

// Values drawn on a bar: readable on its colour
const INSIDE: Record<StepTone | "bill", string> = {
  bill: "text-background",
  neutral: "",
  up: "text-rose-950",
  down: "text-primary-foreground",
};

const signedPeso = (value: number) =>
  Math.abs(value) < 0.005 ? peso(0) : `${value < 0 ? "−" : "+"}${peso(Math.abs(value))}`;

interface Bar {
  label: string;
  sub: string;
  text: string;
  tone: StepTone | "bill";
  from: number;
  to: number;
  isBill: boolean;
}

/**
 * Waterfall from the earlier bill to the later one: each step adds or removes
 * pesos. Columns on wider screens and in print, rows on phones.
 */
export function BillWaterfall({
  start,
  steps,
  end,
}: Readonly<{ start: WaterfallBill; steps: WaterfallStep[]; end: WaterfallBill }>) {
  const bars: Bar[] = [{ ...start, text: peso(start.value), tone: "bill", from: 0, to: start.value, isBill: true }];
  let level = start.value;
  for (const step of steps) {
    bars.push({ ...step, text: signedPeso(step.value), from: level, to: level + step.value, isBill: false });
    level += step.value;
  }
  bars.push({ ...end, text: peso(end.value), tone: "bill", from: 0, to: end.value, isBill: true });

  const scale = waterfallScale(bars.flatMap((b) => (b.isBill ? [b.to] : [b.from, b.to])));
  const span = (bar: Bar) => {
    const low = Math.max(Math.min(bar.from, bar.to), scale.min);
    const high = Math.max(bar.from, bar.to);
    return { start: scale.at(low), size: scale.at(high) - scale.at(low) };
  };
  const daily = steps.find((s) => s.tone !== "neutral");

  return (
    <div className="space-y-4 print:space-y-2">
      <div aria-hidden className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <Swatch tone="bill" label="Bill amount" />
        <Swatch tone="neutral" label="Billing days & cost" />
        {daily && <Swatch tone={daily.tone} label="Daily use" />}
      </div>

      {/* Columns: wider screens and print */}
      <div className="hidden sm:block print:block">
        <div aria-hidden className="relative ml-16 mt-8 h-72 print:mt-6 print:h-52">
          {scale.ticks.map((tick) => (
            <div
              key={tick}
              className={cn("absolute inset-x-0 border-t", tick === scale.min && "border-muted-foreground/50")}
              style={{ bottom: `${scale.at(tick)}%` }}
            >
              <span className="absolute right-full mr-2.5 -translate-y-1/2 text-xs text-muted-foreground tabular-nums">
                {peso(tick).replace(/\.00$/, "")}
              </span>
            </div>
          ))}
          <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${bars.length}, 1fr)` }}>
            {bars.map((bar, i) => {
              const { start: bottom, size } = span(bar);
              // Values sit inside tall step bars, above everything else (h-52 in print is the shortest plot)
              const inside = !bar.isBill && size * 2.08 >= 34;
              return (
                <div key={bar.label} className="relative">
                  <span
                    className={cn("absolute inset-x-[15%] min-h-0.5 rounded-md [print-color-adjust:exact] print:inset-x-[9%]", BAR[bar.tone])}
                    style={{ bottom: `${bottom}%`, height: `${size}%` }}
                  >
                    {bar.isBill && scale.cut && <CutMark />}
                  </span>
                  <span
                    className={cn(
                      "absolute inset-x-0 text-center font-extrabold whitespace-nowrap tabular-nums",
                      bar.isBill ? "text-[17px] print:text-[15px]" : "text-base print:text-sm",
                      inside ? cn("translate-y-1/2", INSIDE[bar.tone]) : cn("mb-1.5", VALUE[bar.tone]),
                    )}
                    style={{ bottom: inside ? `${bottom + size / 2}%` : `${bottom + size}%` }}
                  >
                    {bar.text}
                  </span>
                  {i < bars.length - 1 && (
                    <span
                      className="absolute left-[85%] w-[30%] border-t border-dashed border-muted-foreground/60 print:left-[91%] print:w-[18%]"
                      style={{ bottom: `${scale.at(bar.to)}%` }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
        <ol className="ml-16 mt-3 grid text-center" style={{ gridTemplateColumns: `repeat(${bars.length}, 1fr)` }}>
          {bars.map((bar) => (
            <li key={bar.label} className="px-1">
              <span className="sr-only">{bar.text}: </span>
              <p className="text-sm font-bold">{bar.label}</p>
              <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">{bar.sub}</p>
            </li>
          ))}
        </ol>
      </div>

      {/* Rows: phones */}
      <div className="sm:hidden print:hidden">
        <div aria-hidden className="flex justify-between text-xs text-muted-foreground tabular-nums">
          <span>{peso(scale.min).replace(/\.00$/, "")}</span>
          <span>{peso(scale.max).replace(/\.00$/, "")}</span>
        </div>
        <ol className="divide-y border-t">
          {bars.map((bar) => {
            const { start: left, size } = span(bar);
            return (
              <li key={bar.label} className="grid grid-cols-[1fr_auto] items-baseline gap-x-3 gap-y-1 py-3">
                <p className="font-semibold">{bar.label}</p>
                <p className={cn("text-right font-extrabold whitespace-nowrap tabular-nums", bar.isBill ? "text-lg" : "text-base", VALUE[bar.tone])}>
                  {bar.text}
                </p>
                <p className="col-span-2 text-[13px] text-muted-foreground tabular-nums">{bar.sub}</p>
                <div aria-hidden className="relative col-span-2 mt-1 h-3.5 rounded-full bg-muted">
                  <span
                    className={cn("absolute inset-y-0 min-w-0.5 overflow-hidden rounded-full", BAR[bar.tone])}
                    style={{ left: `${left}%`, width: `${size}%` }}
                  >
                    {bar.isBill && scale.cut && <CutMark across />}
                  </span>
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {scale.cut && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Scissors aria-hidden className="size-3.5 shrink-0" />
          The bill bars are cut at {peso(scale.min).replace(/\.00$/, "")} so the smaller steps stay visible.
        </p>
      )}
    </div>
  );
}

/** Zigzag showing a bill bar doesn't start at ₱0 */
function CutMark({ across }: Readonly<{ across?: boolean }>) {
  return across ? (
    <svg viewBox="0 0 8 14" preserveAspectRatio="none" className="absolute inset-y-0 left-2 h-full w-2 text-card">
      <polyline points="4,0 1,3.5 7,7 1,10.5 4,14" fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  ) : (
    <svg viewBox="0 0 60 8" preserveAspectRatio="none" className="absolute inset-x-0 bottom-3 h-2 w-full text-card">
      <polyline
        points="0,4 5,1 10,6 15,1 20,6 25,1 30,6 35,1 40,6 45,1 50,6 55,1 60,4"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function Swatch({ tone, label }: Readonly<{ tone: StepTone | "bill"; label: string }>) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cn("size-2.5 rounded-[3px] [print-color-adjust:exact]", BAR[tone])} />
      {label}
    </span>
  );
}
