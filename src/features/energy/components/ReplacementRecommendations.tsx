"use client";

import { FormEvent, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ExternalLink, ShoppingBag } from "lucide-react";
import { apiClient } from "@/shared/api";
import { Button, buttonVariants } from "@/components/ui/button";
import { FormError } from "@/shared/ui/FormError";
import { FormInput } from "@/shared/ui/FormInput";
import { FormSelect } from "@/shared/ui/FormSelect";
import { getAxiosErrorMessage } from "@/shared/utils/error";
import { ApplianceResponse, ReferenceSource } from "../types/types";
import {
  CAPACITY_CHOICES,
  CapacityKind,
  RecommendationInputs,
  capacityKindFor,
  kwh,
  paybackText,
  peso,
  recommendationParams,
  safeHttpsUrl,
  loadSaved,
  saveSaved,
  shopeeSearchUrl,
} from "../utils/replacement";

export interface Recommendation {
  current_name: string;
  replacement_name: string;
  quantity: number;
  daily_usage_hours: number;
  electricity_rate_php_kwh: number;
  current_monthly_kwh: number;
  replacement_monthly_kwh: number;
  current_monthly_cost_php: number;
  replacement_monthly_cost_php: number;
  monthly_savings_kwh: number;
  monthly_savings_php: number;
  yearly_savings_php: number;
  three_year_net_savings_php: number | null;
  simple_payback_months: number | null;
  purchase_cost_php: number | null;
  assumptions: string[];
  source: ReferenceSource;
  replacement_wattage_watts: number;
  affiliate_url?: string | null;
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Suggested lower-energy models for one appliance, each compared side by side with the current one */
export function ReplacementRecommendations({ appliance }: Readonly<{ appliance: ApplianceResponse }>) {
  const kind = capacityKindFor(appliance.name);
  // Air conditioners and refrigerators need the per-unit kWh and size before a fair comparison
  const storageKey = `watttipid:recommendation:${appliance.id}`;
  const [inputs, setInputsState] = useState<RecommendationInputs | null>(() =>
    kind ? loadSaved<RecommendationInputs>(storageKey) : null);
  const setInputs = (next: RecommendationInputs) => {
    saveSaved(storageKey, next);
    setInputsState(next);
  };
  const ready = kind === null || inputs !== null;
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["replacementRecommendations", appliance.id, appliance.updated_at, inputs],
    queryFn: async () => (await apiClient.get<Recommendation[]>(
      `/energy/appliances/${appliance.id}/replacement-recommendations`,
      { params: recommendationParams(inputs) },
    )).data,
    enabled: ready,
    staleTime: 0,
    refetchOnMount: "always",
  });
  const message = getAxiosErrorMessage(error);

  return (
    <section className="space-y-3" aria-labelledby="recommendations-title">
      <h3 id="recommendations-title" className="font-semibold">Suggested models to compare</h3>
      {kind && <CapacityInputs kind={kind} appliance={appliance} initial={inputs} onCompare={setInputs} />}
      {ready && isLoading && <p role="status" className="text-sm text-muted-foreground">Checking manufacturer models…</p>}
      {ready && error && (
        <div className="space-y-2">
          <FormError message={typeof message === "string" ? message : "Couldn't load suggested models."} />
          <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>Try again</Button>
        </div>
      )}
      {ready && !error && data?.length === 0 && (
        <p className="text-sm text-muted-foreground">
          {inputs
            ? `The suggested model doesn't use less than ${kwh(inputs.currentMonthlyKwh)} per unit, so there's nothing to save. You can compare any model below.`
            : `No suggested model uses less power than this ${appliance.name.toLowerCase()}. Suggestions cover TVs, light bulbs, 1.0 HP air conditioners and frost-free refrigerators around 210 L for now; you can compare any model below.`}
        </p>
      )}
      {ready && !error && data?.map((item) => (
        <RecommendationCard key={item.replacement_name} item={item} askForPrice={kind !== null && item.purchase_cost_php == null} />
      ))}
    </section>
  );
}

function CapacityInputs({
  kind,
  appliance,
  initial,
  onCompare,
}: Readonly<{
  kind: CapacityKind;
  appliance: ApplianceResponse;
  initial: RecommendationInputs | null;
  onCompare: (inputs: RecommendationInputs) => void;
}>) {
  const choice = CAPACITY_CHOICES[kind];
  const [capacity, setCapacity] = useState<string>(choice.value);
  const [monthlyKwh, setMonthlyKwh] = useState(initial ? String(initial.currentMonthlyKwh) : "");
  const [price, setPrice] = useState(initial?.purchaseCostPhp != null ? String(initial.purchaseCostPhp) : "");
  const isFridge = kind === "fridge";
  // The refrigerator label figure is for a fridge plugged in day and night
  const wrongHours = isFridge && appliance.daily_usage_hours !== 24;
  const otherSize = capacity !== choice.value;
  const kwhValue = Number(monthlyKwh);
  const validKwh = monthlyKwh !== "" && kwhValue > 0 && kwhValue <= 10000;

  // Other sizes have no suggested model yet; take the household to the manual comparison
  const openManual = () => {
    const field = document.getElementById("replacement-name");
    field?.scrollIntoView({ behavior: "smooth", block: "center" });
    field?.focus({ preventScroll: true });
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (otherSize || wrongHours || !validKwh) return;
    onCompare({
      capacity: choice.value,
      currentMonthlyKwh: kwhValue,
      purchaseCostPhp: price === "" ? null : Number(price),
    });
  };

  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border bg-muted/20 p-4" aria-label="Current appliance details">
      <p className="text-sm">
        To compare fairly, enter the size and how much electricity <strong>one</strong> {isFridge ? "refrigerator" : "unit"} uses
        in 30 days now. Use a plug-in meter reading or the current model&apos;s energy label at similar use.
      </p>
      <div className={otherSize ? "grid gap-3 sm:grid-cols-1 sm:max-w-sm" : "grid gap-3 sm:grid-cols-3"}>
        <FormSelect
          id="replacement-capacity"
          label={isFridge ? "Refrigerator type and size" : "Capacity"}
          value={capacity}
          options={[{ value: choice.value, label: choice.label }, { value: "other", label: choice.other }]}
          onChange={(e) => setCapacity(e.target.value)}
        />
        {!otherSize && (<>
        <FormInput
          id="replacement-current-kwh"
          label="Current kWh per unit, 30 days"
          type="number"
          min="0.1"
          max="10000"
          step="any"
          inputMode="decimal"
          value={monthlyKwh}
          onChange={(e) => setMonthlyKwh(e.target.value)}
        />
        <FormInput
          id="replacement-price"
          label="Price for all new units (₱, optional)"
          type="number"
          min="0"
          max="10000000"
          step="0.01"
          inputMode="decimal"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />
        </>)}
      </div>
      {otherSize ? (
        <div className="space-y-2 rounded-lg border border-dashed bg-card p-3 text-sm">
          <p>
            We have a suggested model only for {isFridge ? "frost-free refrigerators around 210 L" : "1.0 HP air conditioners"} so far.
            For your {isFridge ? "refrigerator" : "unit"}, enter any replacement you&apos;re considering in the manual comparison:
            its name and its average watts from the energy label or store listing.
          </p>
          <Button type="button" size="sm" variant="outline" onClick={openManual}>
            Compare a model of my own
          </Button>
        </div>
      ) : wrongHours ? (
        <p className="text-sm text-muted-foreground">
          This comparison is for a refrigerator plugged in 24 hours a day. Your record says{" "}
          {count(appliance.daily_usage_hours, "hour", "hours")}; change it to 24 in your appliance list first.
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">
          {count(appliance.quantity ?? 1, "unit", "units")} at {count(appliance.daily_usage_hours, "hour", "hours")} a day,
          from your appliance record. The price lets us estimate payback.
        </p>
      )}
      {!otherSize && (
        <Button
          type="submit"
          size="sm"
          className="h-auto min-h-8 max-w-full whitespace-normal py-1.5"
          disabled={wrongHours || !validKwh}
        >
          Compare with a suggested model
        </Button>
      )}
    </form>
  );
}

export function RecommendationCard({
  item,
  askForPrice,
  variant = "suggested",
  sizes,
}: Readonly<{
  item: Recommendation;
  askForPrice: boolean;
  /** "manual" is a model the household entered: no referral link */
  variant?: "suggested" | "manual";
  sizes?: { current?: string; replacement?: string };
}>) {
  const sourceLink = safeHttpsUrl(item.source.source_url);
  const productLink = safeHttpsUrl(item.affiliate_url);
  const payback = paybackText(item);
  const keyAssumptions = [
    `${count(item.daily_usage_hours, "hour", "hours")} a day × ${count(item.quantity, "unit", "units")} at your rate of ${peso(item.electricity_rate_php_kwh)}/kWh, 30 days a month`,
    ...(item.source.assumptions ? [item.source.assumptions] : []),
  ];

  return (
    <article className="space-y-4 rounded-xl border border-primary/20 bg-primary/5 p-4 sm:p-5" aria-label={`Comparison with ${item.replacement_name}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            {variant === "manual" ? "Your comparison" : "Suggested model"}
          </p>
          <h4 className="font-semibold break-words">{item.replacement_name}</h4>
        </div>
        {sourceLink && (
          <a
            href={sourceLink}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: "outline", size: "sm", className: "gap-1.5 rounded-lg bg-card" })}
          >
            Model specifications
            <ExternalLink aria-hidden className="size-3.5" />
            <span className="sr-only">(opens {item.source.source_name ?? "the manufacturer's page"})</span>
          </a>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2 sm:gap-3">
        {[
          { label: "Your current", name: item.current_name, kwhValue: item.current_monthly_kwh, cost: item.current_monthly_cost_php, size: sizes?.current },
          { label: variant === "manual" ? "New model" : "Suggested", name: item.replacement_name, kwhValue: item.replacement_monthly_kwh, cost: item.replacement_monthly_cost_php, size: sizes?.replacement },
        ].map((side) => (
          <section key={side.label} className="min-w-0 rounded-lg bg-card p-3 ring-1 ring-border" aria-label={`${side.label}: ${side.name}`}>
            <p className="text-xs font-semibold text-muted-foreground">{side.label}</p>
            <p className="text-sm font-semibold break-words line-clamp-2" title={side.name}>{side.name}</p>
            {side.size && <p className="text-xs text-muted-foreground">Size: {side.size}</p>}
            <dl className="mt-2 space-y-1 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">Per 30 days</dt>
                <dd className="font-bold tabular-nums">{kwh(side.kwhValue)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Running cost</dt>
                <dd className="font-bold tabular-nums">{peso(side.cost)}</dd>
              </div>
            </dl>
          </section>
        ))}
      </div>

      {/* Two peso amounts only fit side by side from tablet width */}
      <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3">
        <div className="rounded-lg bg-card p-3 ring-1 ring-border">
          <dt className="text-xs text-muted-foreground">{item.monthly_savings_php < 0 ? "Higher cost per month" : "Monthly savings"}</dt>
          <dd className="text-xl font-extrabold tracking-tight tabular-nums sm:text-2xl">{peso(item.monthly_savings_php)}</dd>
          <dd className="text-xs text-muted-foreground tabular-nums">{kwh(item.monthly_savings_kwh)} less</dd>
        </div>
        <div className="rounded-lg bg-card p-3 ring-1 ring-border">
          <dt className="text-xs text-muted-foreground">Yearly savings</dt>
          <dd className="text-xl font-extrabold tracking-tight tabular-nums sm:text-2xl">{peso(item.yearly_savings_php)}</dd>
          <dd className="text-xs text-muted-foreground">Electricity only</dd>
        </div>
      </dl>

      {payback ? (
        <p className="text-sm"><span className="font-semibold">Simple payback:</span> {payback}</p>
      ) : askForPrice ? (
        <p className="text-sm text-muted-foreground">Enter a price above to estimate payback.</p>
      ) : null}

      {variant === "suggested" && (productLink ? (
        <div className="space-y-1.5 rounded-lg border bg-card p-3">
          <a
            href={productLink}
            target="_blank"
            rel="sponsored noopener noreferrer"
            className={buttonVariants({ size: "sm", className: "gap-1.5 rounded-lg" })}
          >
            <ShoppingBag aria-hidden className="size-3.5" />
            View product
            <span className="sr-only">(opens a retailer&apos;s page)</span>
          </a>
          <p className="text-xs text-muted-foreground">
            WattTipid may earn a commission if you buy through this link. It doesn&apos;t change this comparison.
          </p>
        </div>
      ) : (
        <div className="space-y-1.5 rounded-lg border border-dashed bg-card p-3">
          <a
            href={shopeeSearchUrl(item.replacement_name)}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ size: "sm", variant: "outline", className: "gap-1.5 rounded-lg" })}
          >
            <ShoppingBag aria-hidden className="size-3.5" />
            Find this model on Shopee
            <span className="sr-only">(opens a Shopee search in a new tab)</span>
          </a>
          <p className="text-xs text-muted-foreground">
            <span className="font-semibold">Referral preview:</span> WattTipid doesn&apos;t earn from this link yet.
            Once affiliate links are set up, this button uses them and WattTipid may earn a commission.
            It never changes this comparison. Check that the listing is the same model before buying.
          </p>
        </div>
      ))}

      <div className="space-y-1">
        <h5 className="text-sm font-semibold">How this is estimated</h5>
        <ul className="list-disc space-y-0.5 pl-4 text-sm text-muted-foreground">
          {keyAssumptions.map((line) => <li key={line}>{line}</li>)}
          {item.source.source_name && (
            <li>
              Model figures from {item.source.source_name}
              {item.source.source_checked_on ? `, reviewed ${item.source.source_checked_on}` : ""}
            </li>
          )}
        </ul>
        <details className="text-sm">
          <summary className="cursor-pointer font-medium">All assumptions ({item.assumptions.length})</summary>
          <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-muted-foreground">
            {item.assumptions.map((line) => <li key={line}>{line}</li>)}
          </ul>
        </details>
      </div>
    </article>
  );
}
