"use client";

import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  applianceSchema,
  ApplianceInput,
  CATEGORIES,
  MAX_APPLIANCE_QUANTITY,
} from "../schemas/appliance.schema";
import {
  DAYS_PER_MONTH,
  estimateMonthlyKwh,
  formatPeso,
} from "../utils/estimates";
import { formatUsage, MAX_DAILY_HOURS, quickUsageFor, splitHours, toHours } from "../utils/usage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Check, Clock, Loader2, Minus, Plus, Zap } from "lucide-react";

interface ApplianceFormProps {
  onSubmit: (data: ApplianceInput) => void;
  onCancel: () => void;
  defaultValues?: Partial<ApplianceInput>;
  submitLabel?: string;
  isLoading?: boolean;
  electricityRate?: number;
}

export function ApplianceForm({
  onSubmit,
  onCancel,
  defaultValues,
  submitLabel = "Save Changes",
  isLoading = false,
  electricityRate,
}: Readonly<ApplianceFormProps>) {
  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<ApplianceInput>({
    resolver: zodResolver(applianceSchema),
    defaultValues: {
      name: "",
      category: "Cooling",
      wattage_watts: 0,
      daily_usage_hours: 0,
      quantity: 1,
      icon: "plug",
      ...defaultValues,
    },
  });

  // Watch fields for live preview calculation
  const wattage = useWatch({ control, name: "wattage_watts" });
  const hours = useWatch({ control, name: "daily_usage_hours" });
  const quantity = useWatch({ control, name: "quantity" });
  const selectedCategory = useWatch({ control, name: "category" });

  const safeWattage = Number(wattage) || 0;
  const safeHours = Number(hours) || 0;
  const safeQuantity = Number(quantity) || 0;
  const liveKwh = estimateMonthlyKwh(safeWattage, safeHours, safeQuantity);
  const hasEstimate = liveKwh > 0;

  const usage = splitHours(safeHours);
  const setHours = (value: number) =>
    setValue("daily_usage_hours", value, { shouldValidate: true, shouldDirty: true });
  const setUsage = (h: number, m: number) => setHours(toHours(h, m));

  const stepQuantity = (delta: number) => {
    const next = Math.min(
      MAX_APPLIANCE_QUANTITY,
      Math.max(1, (Math.round(safeQuantity) || 1) + delta),
    );
    setValue("quantity", next, { shouldValidate: true, shouldDirty: true });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label
            htmlFor="name"
            className="text-xs font-medium text-muted-foreground tracking-wider"
          >
            Appliance Name
          </Label>
          <Input
            id="name"
            placeholder="e.g. Air Conditioner"
            {...register("name")}
            className="rounded-lg"
          />
          {errors.name && (
            <p className="text-xs text-destructive font-medium">
              {errors.name.message}
            </p>
          )}
        </div>

        <div className="space-y-1">
          <Label className="text-xs font-medium text-muted-foreground tracking-wider">
            Category
          </Label>
          <input type="hidden" {...register("category")} />
          <Select
            value={selectedCategory}
            onValueChange={(val) =>
              setValue("category", val as (typeof CATEGORIES)[number], {
                shouldValidate: true,
                shouldDirty: true,
              })
            }
          >
            <SelectTrigger className="w-full rounded-lg">
              <SelectValue placeholder="Select a category" />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.category && (
            <p className="text-xs text-destructive font-medium">
              {errors.category.message}
            </p>
          )}
        </div>

        <div className="space-y-1">
          <Label
            htmlFor="wattage"
            className="text-xs font-medium text-muted-foreground tracking-wider"
          >
            Wattage (W)
          </Label>
          <Input
            id="wattage"
            type="number"
            placeholder="e.g. 1500"
            // Select the starting 0 so typing replaces it instead of giving "0500"
            onFocus={(e) => e.currentTarget.select()}
            {...register("wattage_watts", { valueAsNumber: true })}
            className="rounded-lg"
          />
          {errors.wattage_watts && (
            <p className="text-xs text-destructive font-medium">
              {errors.wattage_watts.message}
            </p>
          )}
        </div>

        <div className="space-y-1">
          <Label
            htmlFor="hours"
            className="text-xs font-medium text-muted-foreground tracking-wider"
          >
            Daily Usage (per day)
          </Label>
          <input type="hidden" {...register("daily_usage_hours", { valueAsNumber: true })} />
          <div className="flex items-center gap-2 rounded-lg border border-input bg-muted/30 px-2 py-1 focus-within:ring-2 focus-within:ring-ring/40">
            <Clock className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            <Input
              id="hours"
              type="number"
              inputMode="numeric"
              min={0}
              max={MAX_DAILY_HOURS}
              step={1}
              value={usage.hours || ""}
              placeholder="0"
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => setUsage(Number(e.target.value), usage.minutes)}
              className="h-8 w-14 border-0 bg-transparent px-1 text-center text-base font-semibold shadow-none focus-visible:ring-0 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              aria-describedby="usage-total"
            />
            <span className="text-sm text-muted-foreground">h</span>
            <Input
              id="minutes"
              type="number"
              inputMode="numeric"
              min={0}
              max={59}
              step={5}
              value={usage.minutes || ""}
              placeholder="0"
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => setUsage(usage.hours, Math.min(59, Number(e.target.value)))}
              className="h-8 w-14 border-0 bg-transparent px-1 text-center text-base font-semibold shadow-none focus-visible:ring-0 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              aria-label="Minutes"
              aria-describedby="usage-total"
            />
            <span className="text-sm text-muted-foreground">min</span>
            <span id="usage-total" className="ml-auto text-xs font-medium text-muted-foreground text-right">
              {safeHours > 0 ? `${formatUsage(safeHours)} a day` : "How long it runs"}
            </span>
          </div>
          <div className="space-y-1 pt-1">
            <p className="text-[11px] text-muted-foreground">
              Typical for {selectedCategory || "this appliance"} · tap to use
            </p>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Typical daily use">
              {quickUsageFor(selectedCategory).map((choice) => {
                const selected = Math.abs(safeHours - choice.hours) < 0.001;
                return (
                  <button
                    key={choice.label}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setHours(Math.round(choice.hours * 10000) / 10000)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
                      selected
                        ? "border-primary bg-primary text-primary-foreground shadow-sm"
                        : "border-border bg-background text-foreground/80 hover:border-primary/50 hover:bg-primary/5"
                    }`}
                  >
                    {selected && <Check className="size-3" aria-hidden />}
                    {choice.label}
                  </button>
                );
              })}
            </div>
          </div>
          {errors.daily_usage_hours && (
            <p className="text-xs text-destructive font-medium">
              {errors.daily_usage_hours.message}
            </p>
          )}
        </div>

        <div className="space-y-1">
          <Label
            htmlFor="quantity"
            className="text-xs font-medium text-muted-foreground tracking-wider"
          >
            How many do you have?
          </Label>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => stepQuantity(-1)}
              disabled={isLoading || safeQuantity <= 1}
              aria-label="One fewer"
              className="rounded-lg shrink-0"
            >
              <Minus className="h-4 w-4" />
            </Button>
            <Input
              id="quantity"
              type="number"
              inputMode="numeric"
              {...register("quantity", { valueAsNumber: true })}
              className="rounded-lg text-center w-20 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => stepQuantity(1)}
              disabled={isLoading || safeQuantity >= MAX_APPLIANCE_QUANTITY}
              aria-label="One more"
              className="rounded-lg shrink-0"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          {errors.quantity ? (
            <p className="text-xs text-destructive font-medium">
              {errors.quantity.message}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              For example, 3 if you have 3 electric fans of the same kind.
            </p>
          )}
        </div>
      </div>

      <div
        aria-live="polite"
        className="flex items-start gap-3 rounded-xl bg-emerald-500/10 px-4 py-3 text-sm text-emerald-900 dark:text-emerald-200"
      >
        <Zap className="h-4 w-4 mt-0.5 shrink-0" />
        {hasEstimate ? (
          <div className="space-y-0.5">
            <p>
              Uses about{" "}
              <strong>{Number(liveKwh.toFixed(1))} kWh a month</strong>
              {electricityRate !== undefined && (
                <>
                  , or about{" "}
                  <strong>{formatPeso(liveKwh * electricityRate)}</strong> on
                  your bill
                </>
              )}
              .
            </p>
            <p className="text-xs opacity-80">
              {safeWattage} W × {safeQuantity}{" "}
              {safeQuantity === 1 ? "unit" : "units"} × {formatUsage(safeHours)} a day ×{" "}
              {DAYS_PER_MONTH} days
              {electricityRate !== undefined &&
                ` × ₱${electricityRate.toFixed(2)} per kWh`}
            </p>
          </div>
        ) : (
          <p>Enter the wattage and hours to see what it costs each month.</p>
        )}
      </div>

      <div className="flex items-center justify-end gap-3 pt-4 border-t">
        <Button variant="outline" onClick={onCancel} disabled={isLoading}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
          {isLoading ? "Saving..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}
