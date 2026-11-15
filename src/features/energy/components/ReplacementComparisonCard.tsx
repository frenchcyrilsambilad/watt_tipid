"use client";

import { FormEvent, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import { ExternalLink } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { FormInput } from "@/shared/ui/FormInput";
import { FormSelect } from "@/shared/ui/FormSelect";
import { FormError } from "@/shared/ui/FormError";
import { getAxiosErrorMessage } from "@/shared/utils/error";
import { ApplianceResponse, ReferenceSource } from "../types/types";
import { ReferenceSourceDetails } from "./ReferenceSourceDetails";

interface Comparison {
  current_name: string; replacement_name: string; quantity: number; daily_usage_hours: number;
  electricity_rate_php_kwh: number; current_monthly_kwh: number; replacement_monthly_kwh: number;
  current_monthly_cost_php: number; replacement_monthly_cost_php: number;
  monthly_savings_php: number; yearly_savings_php: number;
  three_year_net_savings_php: number | null; simple_payback_months: number | null;
  assumptions: string[]; source: ReferenceSource;
}

interface Recommendation extends Comparison {
  replacement_wattage_watts: number;
}
const peso = (n: number) => n.toLocaleString("en-PH", { style: "currency", currency: "PHP" });
const kwh = (n: number) => `${n.toLocaleString("en-PH", { maximumFractionDigits: 1 })} kWh`;
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
// Model suggestions currently cover these; start there so a suggestion shows without searching
const SUGGESTED_KINDS = /\b(?:tv|television|bulb|lightbulb)\b/i;

export function ReplacementComparisonCard({ appliances, showRecommendations }: Readonly<{
  appliances: ApplianceResponse[];
  showRecommendations: boolean;
}>) {
  const active = appliances.filter((a) => a.is_active);
  const [selected, setSelected] = useState("");
  const appliance = active.find((a) => a.id === selected)
    ?? (showRecommendations ? active.find((a) => SUGGESTED_KINDS.test(a.name)) : undefined)
    ?? active[0];
  if (!appliance) return null;
  return (
    <section className="rounded-2xl border bg-card p-5 space-y-4" aria-labelledby="replacement-title">
      <h2 id="replacement-title" className="text-xl font-bold">Compare a possible replacement</h2>
      <p className="text-sm text-muted-foreground">Compare running costs using the hours, quantity and electricity rate you saved.</p>
      <FormSelect id="replacement-appliance" label="Your current appliance" value={appliance.id} options={active.map((a) => ({ value: a.id, label: a.name }))} onChange={(e) => setSelected(e.target.value)} />
      {showRecommendations && <Recommendations appliance={appliance} />}
      <ComparisonForm key={`${appliance.id}@${appliance.updated_at}`} appliance={appliance} />
    </section>
  );
}

function Recommendations({ appliance }: Readonly<{ appliance: ApplianceResponse }>) {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["replacementRecommendations", appliance.id, appliance.updated_at],
    queryFn: async () => (await apiClient.get<Recommendation[]>(
      `/energy/appliances/${appliance.id}/replacement-recommendations`,
    )).data,
    staleTime: 0,
    refetchOnMount: "always",
  });

  return (
    <section className="space-y-3" aria-labelledby="recommendations-title">
      <h3 id="recommendations-title" className="font-semibold">Suggested models to compare</h3>
      {isLoading && <p role="status" className="text-sm text-muted-foreground">Checking manufacturer models…</p>}
      {error && (
        <div className="space-y-2">
          <FormError message={getAxiosErrorMessage(error) ?? "Couldn't load suggested models."} />
          <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>Try again</Button>
        </div>
      )}
      {!error && data?.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No suggested model uses less power than this {appliance.name.toLowerCase()}. Suggestions cover TVs and light
          bulbs for now; you can compare any model below.
        </p>
      )}
      {!error && data?.map((item) => {
        const link = item.source.source_url && /^https?:\/\//i.test(item.source.source_url) ? item.source.source_url : null;
        return (
          <article key={item.replacement_name} className="space-y-4 rounded-xl border border-primary/20 bg-primary/5 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">Suggested model</p>
                <h4 className="font-semibold">{item.replacement_name}</h4>
              </div>
              {link && (
                <a
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonVariants({ variant: "outline", size: "sm", className: "gap-1.5 rounded-lg bg-card" })}
                >
                  See model details
                  <ExternalLink aria-hidden className="size-3.5" />
                  <span className="sr-only">(opens {item.source.source_name ?? "the manufacturer's page"})</span>
                </a>
              )}
            </div>
            <dl className="grid grid-cols-2 gap-3">
              {[["Estimated monthly savings", item.monthly_savings_php], ["Estimated yearly savings", item.yearly_savings_php]].map(([label, value]) => (
                <div key={label} className="rounded-lg bg-card p-3 ring-1 ring-border">
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="text-xl font-extrabold tracking-tight tabular-nums sm:text-2xl">{peso(Number(value))}</dd>
                </div>
              ))}
            </dl>
            <div className="space-y-1">
              <h5 className="text-sm font-semibold">How this is estimated</h5>
              <ul className="list-disc space-y-0.5 pl-4 text-sm text-muted-foreground">
                <li>{appliance.wattage_watts} W now compared with {item.replacement_wattage_watts} W for this model</li>
                <li>
                  {count(item.daily_usage_hours, "hour", "hours")} a day × {count(item.quantity, "unit", "units")} at your
                  rate of {peso(item.electricity_rate_php_kwh)}/kWh
                </li>
                <li>30 days a month; electricity only, so the purchase price isn&apos;t included</li>
                {item.source.assumptions && <li>{item.source.assumptions}</li>}
                {item.source.source_name && (
                  <li>
                    Specs from {item.source.source_name}
                    {item.source.source_checked_on ? `, reviewed ${item.source.source_checked_on}` : ""}
                  </li>
                )}
              </ul>
            </div>
          </article>
        );
      })}
    </section>
  );
}

function ComparisonForm({ appliance }: Readonly<{ appliance: ApplianceResponse }>) {
  const [values, setValues] = useState({ name: "", watts: "", cost: "", age: "", source: "", url: "" });
  const comparison = useMutation({ mutationFn: async () => {
    const response = await apiClient.post<Comparison>(`/energy/appliances/${appliance.id}/replacement-comparison`, {
      replacement_name: values.name.trim(), replacement_wattage_watts: Number(values.watts),
      purchase_cost_php: values.cost === "" ? null : Number(values.cost),
      existing_age_years: values.age === "" ? null : Number(values.age),
      source_name: values.source.trim(), source_url: values.url.trim(),
    });
    return response.data;
  } });
  const change = (key: keyof typeof values, value: string) => {
    setValues((previous) => ({ ...previous, [key]: value }));
    comparison.reset();
  };
  const submit = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); comparison.mutate(); };
  const result = comparison.data;
  const error = getAxiosErrorMessage(comparison.error);
  return (
    <div className="space-y-4">
      <p className="text-sm">Current inputs: {appliance.wattage_watts} W × {appliance.daily_usage_hours} operating hours/day × {appliance.quantity ?? 1} unit(s). Correct these in your appliance record before comparing.</p>
      <form onSubmit={submit} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <FormInput id="replacement-name" label="Replacement model / scenario" required maxLength={120} value={values.name} onChange={(e) => change("name", e.target.value)} disabled={comparison.isPending} />
          <FormInput id="replacement-watts" label="Comparable average operating watts (W)" type="number" required min="0.01" max="10000" step="any" value={values.watts} onChange={(e) => change("watts", e.target.value)} disabled={comparison.isPending} />
          <FormInput id="replacement-cost" label="Total purchase cost for all units (PHP, optional)" type="number" min="0" max="10000000" step="0.01" value={values.cost} onChange={(e) => change("cost", e.target.value)} disabled={comparison.isPending} />
          <FormInput id="replacement-age" label="Age of current appliance (years, optional)" type="number" min="0" max="100" step="0.1" value={values.age} onChange={(e) => change("age", e.target.value)} disabled={comparison.isPending} />
          <FormInput id="replacement-source" label="Source / energy label model (optional)" maxLength={160} value={values.source} onChange={(e) => change("source", e.target.value)} disabled={comparison.isPending} />
          <FormInput id="replacement-url" label="Source URL (optional)" type="url" maxLength={1000} value={values.url} onChange={(e) => change("url", e.target.value)} disabled={comparison.isPending} />
        </div>
        <p className="text-xs text-muted-foreground">Match capacity and operating conditions. For refrigerators and inverter air conditioners, maximum rated watts × all hours plugged in can overestimate use. Check the <a className="underline" href="https://pelp.eumb.ph/product-list" target="_blank" rel="noopener noreferrer">DOE energy-label directory</a> or use measured average power.</p>
        <FormError message={typeof error === "string" ? error : null} />
        <Button type="submit" disabled={comparison.isPending || !values.name.trim()}>{comparison.isPending ? "Calculating…" : "Compare estimates"}</Button>
      </form>
      {result && <div className="space-y-3 border-t pt-4" aria-live="polite">
        <h3 className="font-bold">{result.monthly_savings_php > 0 ? `${peso(result.monthly_savings_php)} estimated savings per month` : result.monthly_savings_php < 0 ? `${peso(-result.monthly_savings_php)} higher estimated cost per month` : "No estimated running-cost change"}</h3>
        <div className="overflow-x-auto"><table className="w-full text-left text-sm"><caption className="sr-only">Current and replacement monthly estimates</caption><thead><tr><th scope="col" className="p-2">Per 30 days</th><th scope="col" className="p-2">{result.current_name}</th><th scope="col" className="p-2">{result.replacement_name}</th></tr></thead><tbody><tr><th scope="row" className="p-2">Consumption</th><td className="p-2 whitespace-nowrap tabular-nums">{kwh(result.current_monthly_kwh)}</td><td className="p-2 whitespace-nowrap tabular-nums">{kwh(result.replacement_monthly_kwh)}</td></tr><tr><th scope="row" className="p-2">Running cost</th><td className="p-2 whitespace-nowrap tabular-nums">{peso(result.current_monthly_cost_php)}</td><td className="p-2 whitespace-nowrap tabular-nums">{peso(result.replacement_monthly_cost_php)}</td></tr></tbody></table></div>
        <p className="text-sm">Rate: {peso(result.electricity_rate_php_kwh)}/kWh · {result.daily_usage_hours} hours/day · {result.quantity} unit(s).</p>
        <p className="text-sm">Annual estimated difference: {peso(result.yearly_savings_php)}. {result.three_year_net_savings_php == null ? "Enter a purchase cost to estimate payback and the three-year net difference." : `Three-year estimated net savings after purchase: ${peso(result.three_year_net_savings_php)}. Simple payback: ${result.simple_payback_months == null ? "not established" : `${result.simple_payback_months} months`}.`}</p>
        <ReferenceSourceDetails source={result.source} audience="household" />
        <details><summary className="cursor-pointer text-sm font-semibold">Assumptions and limitations</summary><ul className="list-disc pl-5 text-xs space-y-1 mt-2">{result.assumptions.map((a) => <li key={a}>{a}</li>)}</ul></details>
      </div>}
    </div>
  );
}
