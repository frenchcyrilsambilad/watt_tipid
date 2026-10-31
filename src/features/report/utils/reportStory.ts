export type DriverKey = "period" | "dailyUse" | "rate";

export interface BillDriver {
  key: DriverKey;
  /** Pesos this part moved the bill, same sign as the bill change */
  value: number;
}

export interface BillStory {
  /**
   * - only: the one part that moved the bill its way (the others pushed back)
   * - mainly: the biggest of several, with at least two thirds of all the movement
   * - both: the two biggest, when neither clearly leads
   */
  kind: "only" | "mainly" | "both";
  drivers: BillDriver[];
}

/**
 * Which parts moved the bill in its own direction, biggest first, or null when
 * the bill didn't change. Uses the displayed (reconciled) effects.
 */
export function billStory(effects: Readonly<Record<DriverKey | "total", number>>): BillStory | null {
  const { total } = effects;
  if (Math.abs(total) < 0.005) return null;
  const parts = (["period", "dailyUse", "rate"] as const).map((key) => ({ key, value: effects[key] }));
  // The parts add up to the total, so at least one moves the same way
  const sameWay = parts
    .filter((p) => Math.sign(p.value) === Math.sign(total))
    .sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
  const moved = parts.reduce((sum, p) => sum + Math.abs(p.value), 0);
  const [top, next] = sameWay;
  if (!next) return { kind: "only", drivers: [top] };
  if (Math.abs(top.value) >= (moved * 2) / 3) return { kind: "mainly", drivers: [top] };
  return { kind: "both", drivers: [top, next] };
}

/** 1, 2 or 5 × a power of ten, at least `rough` */
const niceStep = (rough: number) => {
  const power = 10 ** Math.floor(Math.log10(rough));
  const n = rough / power;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * power;
};

export interface WaterfallScale {
  min: number;
  max: number;
  ticks: number[];
  /** True when the axis starts above ₱0, so full-bill bars are cut */
  cut: boolean;
  /** Position of a peso amount from 0 (axis bottom) to 100 (axis top) */
  at: (value: number) => number;
}

/**
 * Axis for a bill waterfall. When the steps are small next to the bills, the
 * axis starts above ₱0 so the steps stay visible; `cut` says so.
 */
export function waterfallScale(levels: number[]): WaterfallScale {
  const low = Math.min(...levels);
  const high = Math.max(...levels);
  const span = Math.max(high - low, high * 0.05, 1);
  const step = niceStep(span / 3);
  const max = Math.ceil(high / step) * step || step;
  const floor = Math.floor((low - span * 0.25) / step) * step;
  // Only cut when a ₱0 axis would leave the steps squeezed into the top of the chart
  const min = floor > max * 0.3 ? floor : 0;
  const ticks: number[] = [];
  for (let t = min; t <= max + step / 2; t += step) ticks.push(t);
  return { min, max, ticks, cut: min > 0, at: (value) => ((value - min) / (max - min)) * 100 };
}
