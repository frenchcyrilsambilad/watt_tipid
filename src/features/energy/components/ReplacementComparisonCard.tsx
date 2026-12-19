"use client";

import { FormEvent, useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import { Button } from "@/components/ui/button";
import { FormInput } from "@/shared/ui/FormInput";
import { FormSelect } from "@/shared/ui/FormSelect";
import { FormError } from "@/shared/ui/FormError";
import { getAxiosErrorMessage } from "@/shared/utils/error";
import { ApplianceResponse, ReferenceSource } from "../types/types";
import { usageFactor } from "../utils/estimates";
import { RecommendationCard, ReplacementRecommendations } from "./ReplacementRecommendations";
import { SIZE_UNIT, capacityKindFor, hasSuggestions, loadSaved, saveSaved, sizesDiffer, wattsFromMonthlyKwh } from "../utils/replacement";

interface Comparison {
  current_name: string; replacement_name: string; quantity: number; daily_usage_hours: number;
  electricity_rate_php_kwh: number; current_monthly_kwh: number; replacement_monthly_kwh: number;
  current_monthly_cost_php: number; replacement_monthly_cost_php: number;
  monthly_savings_php: number; yearly_savings_php: number;
  three_year_net_savings_php: number | null; simple_payback_months: number | null;
  assumptions: string[]; source: ReferenceSource;
}

const peso = (n: number) => n.toLocaleString("en-PH", { style: "currency", currency: "PHP" });
const kwh = (n: number) => `${n.toLocaleString("en-PH", { maximumFractionDigits: 1 })} kWh`;

export function ReplacementComparisonCard({ appliances, showRecommendations }: Readonly<{
  appliances: ApplianceResponse[];
  showRecommendations: boolean;
}>) {
  const active = appliances.filter((a) => a.is_active);
  const [selected, setSelected] = useState("");
  const appliance = active.find((a) => a.id === selected)
    ?? (showRecommendations ? active.find((a) => hasSuggestions(a.name)) : undefined)
    ?? active[0];
  if (!appliance) return null;
  return (
    <section className="rounded-2xl border bg-card p-5 space-y-4" aria-labelledby="replacement-title">
      <h2 id="replacement-title" className="text-xl font-bold">Compare a possible replacement</h2>
      <p className="text-sm text-muted-foreground">Compare running costs using the hours, quantity and electricity rate you saved.</p>
      <FormSelect id="replacement-appliance" label="Your current appliance" value={appliance.id} options={active.map((a) => ({ value: a.id, label: a.name }))} onChange={(e) => setSelected(e.target.value)} />
      {showRecommendations && <ReplacementRecommendations key={appliance.id} appliance={appliance} />}
      <ComparisonForm key={`${appliance.id}@${appliance.updated_at}`} appliance={appliance} />
    </section>
  );
}

function ComparisonForm({ appliance }: Readonly<{ appliance: ApplianceResponse }>) {
  const empty = { name: "", watts: "", cost: "", age: "", source: "", url: "", currentSize: "", newSize: "", labelKwh: "" };
  const storageKey = `watttipid:comparison:${appliance.id}`;
  const [values, setValues] = useState<typeof empty>(() => ({ ...empty, ...loadSaved<Partial<typeof empty>>(storageKey) }));
  const kind = capacityKindFor(appliance.name);
  const unit = kind ? SIZE_UNIT[kind] : null;
  const noun = kind === "fridge" ? "refrigerator" : kind === "ac" ? "air conditioner" : "appliance";
  const hours = appliance.daily_usage_hours;
  const duty = appliance.duty_cycle_percent ?? 100;
  const days = appliance.days_per_week ?? 7;
  const share = usageFactor(duty, days);
  const recordedKwh = (appliance.wattage_watts * hours * 30 * share) / 1000;
  const sizeMismatch = sizesDiffer(Number(values.currentSize), Number(values.newSize));
  // Typing the new model's label kWh fills in its average watts at the saved hours
  const changeLabelKwh = (value: string) => {
    const watts = wattsFromMonthlyKwh(Number(value), hours, share);
    setValues((previous) => ({ ...previous, labelKwh: value, ...(watts != null ? { watts: String(watts) } : {}) }));
    comparison.reset();
  };
  const comparison = useMutation({ mutationFn: async () => {
    const response = await apiClient.post<Comparison>(`/energy/appliances/${appliance.id}/replacement-comparison`, {
      replacement_name: values.name.trim(), replacement_wattage_watts: Number(values.watts),
      purchase_cost_php: values.cost === "" ? null : Number(values.cost),
      existing_age_years: values.age === "" ? null : Number(values.age),
      source_name: values.source.trim(), source_url: values.url.trim(),
    });
    return response.data;
  }, onSuccess: () => saveSaved(storageKey, values) });
  // Show the last comparison again when the household comes back to this appliance
  useEffect(() => {
    if (values.name.trim() && Number(values.watts) > 0) comparison.mutate();
    // Runs once on open; later comparisons start from the form
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const clear = () => {
    saveSaved(storageKey, null);
    setValues(empty);
    comparison.reset();
  };
  const change = (key: keyof typeof values, value: string) => {
    setValues((previous) => ({ ...previous, [key]: value }));
    comparison.reset();
  };
  const submit = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); comparison.mutate(); };
  const result = comparison.data;
  const error = getAxiosErrorMessage(comparison.error);
  return (
    <div className="space-y-4">
      <p className="text-sm">
        Your current {noun}: {appliance.wattage_watts} W × {hours} hours a day × {appliance.quantity ?? 1} unit(s)
        {duty < 100 && <> × {duty}% running time</>}
        {days < 7 && <> × {days} days a week</>}
        {" "}≈ {kwh(recordedKwh)} per unit in 30 days. Correct these in your appliance record before comparing.
      </p>
      {kind === "fridge" && (
        <p className="text-xs text-muted-foreground">
          A refrigerator&apos;s compressor turns on and off, so nameplate watts × 24 hours overstates its use. In your
          appliance list, set its running time at full power (about 40% is typical). If you know its label or meter reading
          in kWh per month, you can instead set its watts to that number ÷ 0.72 and keep 100% (for example, 45 kWh ÷ 0.72 = 62.5 W).
        </p>
      )}
      <form onSubmit={submit} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <FormInput id="replacement-name" label={`New ${noun} to compare (brand and model)`} placeholder={kind === "fridge" ? "e.g. Haier 7 cu ft inverter" : kind === "ac" ? "e.g. 1.5 HP inverter split type" : "e.g. LED TV 43-inch"} required maxLength={120} value={values.name} onChange={(e) => change("name", e.target.value)} disabled={comparison.isPending} />
          {unit && (
            <>
              <FormInput id="current-size" label={`Your current ${noun} size (${unit})`} type="number" min="0" max="100" step="any" value={values.currentSize} onChange={(e) => change("currentSize", e.target.value)} disabled={comparison.isPending} />
              <FormInput id="new-size" label={`New ${noun} size (${unit})`} type="number" min="0" max="100" step="any" value={values.newSize} onChange={(e) => change("newSize", e.target.value)} disabled={comparison.isPending} />
            </>
          )}
          <FormInput id="replacement-label-kwh" label={`New model's energy-label kWh per month (optional)`} type="number" min="0" max="10000" step="any" value={values.labelKwh} onChange={(e) => changeLabelKwh(e.target.value)} disabled={comparison.isPending} />
          <FormInput id="replacement-watts" label={share < 1 ? "New model's rated watts (W), same running time as yours" : "New model's average watts (W)"} type="number" required min="0.01" max="10000" step="any" value={values.watts} onChange={(e) => change("watts", e.target.value)} disabled={comparison.isPending} />
          <FormInput id="replacement-cost" label="Total purchase cost for all units (PHP, optional)" type="number" min="0" max="10000000" step="0.01" value={values.cost} onChange={(e) => change("cost", e.target.value)} disabled={comparison.isPending} />
          <FormInput id="replacement-age" label="Age of current appliance (years, optional)" type="number" min="0" max="100" step="0.1" value={values.age} onChange={(e) => change("age", e.target.value)} disabled={comparison.isPending} />
          <FormInput id="replacement-source" label="Source / energy label model (optional)" maxLength={160} value={values.source} onChange={(e) => change("source", e.target.value)} disabled={comparison.isPending} />
          <FormInput id="replacement-url" label="Source URL (optional)" type="url" maxLength={1000} value={values.url} onChange={(e) => change("url", e.target.value)} disabled={comparison.isPending} />
        </div>
        {sizeMismatch && (
          <p role="status" className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-950 dark:text-amber-50">
            These sizes differ by more than 15%. For a fair result, compare a new {noun} of about the same size ({values.currentSize} {unit}).
          </p>
        )}
        {values.labelKwh && wattsFromMonthlyKwh(Number(values.labelKwh), hours, share) != null && (
          <p className="text-xs text-muted-foreground">
            {values.labelKwh} kWh a month at {hours} hours a day ≈ {wattsFromMonthlyKwh(Number(values.labelKwh), hours, share)} W average, filled in above.
          </p>
        )}
        <p className="text-xs text-muted-foreground">Match capacity and operating conditions. For refrigerators and inverter air conditioners, maximum rated watts × all hours plugged in can overestimate use. Check the <a className="underline" href="https://pelp.eumb.ph/product-list" target="_blank" rel="noopener noreferrer">DOE energy-label directory</a> or use measured average power.</p>
        <FormError message={typeof error === "string" ? error : null} />
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" disabled={comparison.isPending || !values.name.trim()}>{comparison.isPending ? "Calculating…" : "Compare estimates"}</Button>
          {(values.name || result) && (
            <Button type="button" variant="ghost" size="sm" onClick={clear} disabled={comparison.isPending}>Clear</Button>
          )}
        </div>
      </form>
      {result && (
        <div className="space-y-2 border-t pt-4" aria-live="polite">
          <RecommendationCard
            variant="manual"
            askForPrice={false}
            sizes={unit ? {
              current: values.currentSize ? `${values.currentSize} ${unit}` : undefined,
              replacement: values.newSize ? `${values.newSize} ${unit}` : undefined,
            } : undefined}
            item={{
              ...result,
              monthly_savings_kwh: Math.round((result.current_monthly_kwh - result.replacement_monthly_kwh) * 10) / 10,
              purchase_cost_php: values.cost === "" ? null : Number(values.cost),
              replacement_wattage_watts: Number(values.watts),
              affiliate_url: null,
            }}
          />
          {result.three_year_net_savings_php != null && (
            <p className="text-sm text-muted-foreground">
              Three-year estimated net savings after purchase: {peso(result.three_year_net_savings_php)}.
            </p>
          )}
          {!values.cost && <p className="text-sm text-muted-foreground">Enter a purchase cost above to estimate payback.</p>}
        </div>
      )}
    </div>
  );
}
