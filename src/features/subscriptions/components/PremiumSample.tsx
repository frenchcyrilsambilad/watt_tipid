import { formatCentavos } from "../utils/format";
import { sampleSavings } from "../utils/checkout";
import { DEFAULT_ELECTRICITY_RATE } from "@/features/saving_tips/constants/constants";

/**
 * Example inputs for the sample beside the Premium button. They are illustrative, not a quote:
 * the replacement figure is the 1.0 HP inverter energy label the backend compares against.
 */
export const PREMIUM_SAMPLE = {
  appliance: "1.0 HP air conditioner",
  currentMonthlyKwh: 180,
  replacementMonthlyKwh: 75.6,
  hoursPerDay: 9,
  ratePhpPerKwh: Number(DEFAULT_ELECTRICITY_RATE),
  purchasePricePhp: 30000,
} as const;

const kwh = (value: number) => `${value.toLocaleString("en-PH", { maximumFractionDigits: 1 })} kWh`;
const php = (value: number) => formatCentavos(Math.round(value * 100));

/** A labelled sample of what Premium's replacement comparison shows */
export function PremiumSample() {
  const s = PREMIUM_SAMPLE;
  const { kwhSaved, pesoSaved, paybackMonths } = sampleSavings({
    currentMonthlyKwh: s.currentMonthlyKwh,
    replacementMonthlyKwh: s.replacementMonthlyKwh,
    ratePhpPerKwh: s.ratePhpPerKwh,
    purchasePricePhp: s.purchasePricePhp,
  });

  return (
    <figure className="space-y-3 rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm" aria-labelledby="premium-sample-title">
      <figcaption className="flex flex-wrap items-center justify-between gap-2">
        <span id="premium-sample-title" className="font-semibold">Sample replacement comparison</span>
        <span className="rounded-full bg-card px-2 py-0.5 text-xs font-semibold text-muted-foreground ring-1 ring-border">
          Example figures
        </span>
      </figcaption>

      <table className="w-full text-left tabular-nums">
        <caption className="sr-only">Monthly use of the current and replacement {s.appliance}</caption>
        <thead>
          <tr className="text-xs text-muted-foreground">
            <th scope="col" className="pb-1 font-medium">Per 30 days</th>
            <th scope="col" className="pb-1 text-right font-medium">Current</th>
            <th scope="col" className="pb-1 text-right font-medium">Inverter</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row" className="py-0.5 font-normal">Electricity</th>
            <td className="py-0.5 text-right whitespace-nowrap">{kwh(s.currentMonthlyKwh)}</td>
            <td className="py-0.5 text-right whitespace-nowrap">{kwh(s.replacementMonthlyKwh)}</td>
          </tr>
          <tr>
            <th scope="row" className="py-0.5 font-normal">Cost</th>
            <td className="py-0.5 text-right whitespace-nowrap">{php(s.currentMonthlyKwh * s.ratePhpPerKwh)}</td>
            <td className="py-0.5 text-right whitespace-nowrap">{php(s.replacementMonthlyKwh * s.ratePhpPerKwh)}</td>
          </tr>
        </tbody>
      </table>

      <dl className="grid grid-cols-2 gap-2">
        <div className="rounded-lg bg-card p-2 ring-1 ring-border">
          <dt className="text-xs text-muted-foreground">Monthly savings</dt>
          <dd className="font-bold tabular-nums">{php(pesoSaved)}</dd>
          <dd className="text-xs text-muted-foreground tabular-nums">{kwh(kwhSaved)}</dd>
        </div>
        <div className="rounded-lg bg-card p-2 ring-1 ring-border">
          <dt className="text-xs text-muted-foreground">Simple payback</dt>
          <dd className="font-bold tabular-nums">
            {paybackMonths == null ? "—" : `${paybackMonths.toLocaleString("en-PH")} months`}
          </dd>
          <dd className="text-xs text-muted-foreground tabular-nums">on a {php(s.purchasePricePhp)} price</dd>
        </div>
      </dl>

      <p className="text-xs text-muted-foreground">
        Assumes one {s.appliance} used {s.hoursPerDay} hours a day, {kwh(s.currentMonthlyKwh)} a month now, a
        replacement rated {kwh(s.replacementMonthlyKwh)} on its energy label at the same hours,{" "}
        {php(s.ratePhpPerKwh)} per kWh and an example price of {php(s.purchasePricePhp)}. Premium uses your own
        appliance, hours and rate.
      </p>
    </figure>
  );
}
