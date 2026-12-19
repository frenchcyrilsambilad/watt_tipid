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
  DEFAULT_DAYS_PER_WEEK,
  DEFAULT_DUTY_CYCLE_PERCENT,
  DUTY_CYCLE_PRESETS,
  estimateMonthlyKwh,
  formatPeso,
  suggestedDutyCycle,
  usageDaysPerMonth,
} from "../utils/estimates";
import { formatUsage, MAX_DAILY_HOURS, splitHours, toHours } from "../utils/usage";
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
import { Loader2, Minus, Plus, Zap } from "lucide-react";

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
      duty_cycle_percent: DEFAULT_DUTY_CYCLE_PERCENT,
      days_per_week: DEFAULT_DAYS_PER_WEEK,
      icon: "plug",
      ...defaultValues,
    },
  });

  // Watch fields for live preview calculation
  const wattage = useWatch({ control, name: "wattage_watts" });
  const hours = useWatch({ control, name: "daily_usage_hours" });
  const quantity = useWatch({ control, name: "quantity" });
  const selectedCategory = useWatch({ control, name: "category" });
  const name = useWatch({ control, name: "name" });
  const dutyCycle = useWatch({ control, name: "duty_cycle_percent" });
  const daysPerWeek = useWatch({ control, name: "days_per_week" });

  const safeWattage = Number(wattage) || 0;
  const safeHours = Number(hours) || 0;
  const safeQuantity = Number(quantity) || 0;
  const safeDuty = Number(dutyCycle) || DEFAULT_DUTY_CYCLE_PERCENT;
  const safeDays = Number(daysPerWeek) || DEFAULT_DAYS_PER_WEEK;
  const liveKwh = estimateMonthlyKwh(safeWattage, safeHours, safeQuantity, safeDuty, safeDays);
  const suggestion = suggestedDutyCycle(name);
  const setDuty = (value: number) =>
    setValue("duty_cycle_percent", value, { shouldValidate: true, shouldDirty: true });
  const setDays = (value: number) =>
    setValue("days_per_week", value, { shouldValidate: true, shouldDirty: true });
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
          <div className="grid grid-cols-2 gap-2">
            <div className="relative">
              <Input
                id="hours"
                type="number"
                inputMode="numeric"
                min={0}
                max={MAX_DAILY_HOURS}
                step={1}
                value={usage.hours || ""}
                placeholder="0"
                onChange={(e) => setUsage(Number(e.target.value), usage.minutes)}
                className="rounded-lg pr-14"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                hours
              </span>
            </div>
            <div className="relative">
              <Input
                id="minutes"
                type="number"
                inputMode="numeric"
                min={0}
                max={59}
                step={1}
                value={usage.minutes || ""}
                placeholder="0"
                onChange={(e) => setUsage(usage.hours, Math.min(59, Number(e.target.value)))}
                className="rounded-lg pr-16"
                aria-label="Minutes"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                minutes
              </span>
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
            How many of this same model?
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
              Count only units with the same brand, model and wattage, used about the same hours.
              A different brand or size? Add it as a separate appliance.
            </p>
          )}
        </div>

        <div className="space-y-2 md:col-span-2 rounded-xl border border-border p-3">
          <Label
            htmlFor="duty-cycle"
            className="text-xs font-medium text-muted-foreground tracking-wider"
          >
            Running time at full power
          </Label>
          <p className="text-xs text-muted-foreground">
            Refrigerators and aircons switch their compressor on and off (inverter models slow down),
            so they don&apos;t use full watts the whole time they&apos;re on. Keep 100% for TVs, fans,
            lights and most other appliances.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {DUTY_CYCLE_PRESETS.map((preset) => (
              <Button
                key={preset.key}
                type="button"
                size="sm"
                variant={safeDuty === preset.percent ? "default" : "outline"}
                aria-pressed={safeDuty === preset.percent}
                onClick={() => setDuty(preset.percent)}
                disabled={isLoading}
                className="rounded-lg"
              >
                {preset.label} · {preset.percent}%
              </Button>
            ))}
            <div className="relative w-24">
              <Input
                id="duty-cycle"
                type="number"
                inputMode="numeric"
                min={1}
                max={100}
                step={1}
                onFocus={(e) => e.currentTarget.select()}
                {...register("duty_cycle_percent", { valueAsNumber: true })}
                className="rounded-lg pr-7"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                %
              </span>
            </div>
          </div>
          {errors.duty_cycle_percent ? (
            <p className="text-xs text-destructive font-medium">
              {errors.duty_cycle_percent.message}
            </p>
          ) : (
            suggestion &&
            safeDuty !== suggestion.percent && (
              <p className="text-xs text-amber-800 dark:text-amber-200">
                A typical {suggestion.label.toLowerCase()} runs at full power about {suggestion.percent}%
                of the time.{" "}
                <button
                  type="button"
                  className="font-medium underline underline-offset-2"
                  onClick={() => setDuty(suggestion.percent)}
                >
                  Use {suggestion.percent}%
                </button>
              </p>
            )
          )}
        </div>

        <div className="space-y-2 md:col-span-2">
          <Label className="text-xs font-medium text-muted-foreground tracking-wider">
            Days used per week
          </Label>
          <input type="hidden" {...register("days_per_week", { valueAsNumber: true })} />
          <div role="group" aria-label="Days used per week" className="flex flex-wrap gap-1.5">
            {[1, 2, 3, 4, 5, 6, 7].map((day) => (
              <Button
                key={day}
                type="button"
                size="sm"
                variant={safeDays === day ? "default" : "outline"}
                aria-pressed={safeDays === day}
                aria-label={day === 7 ? "Every day" : `${day} ${day === 1 ? "day" : "days"} a week`}
                onClick={() => setDays(day)}
                disabled={isLoading}
                className="rounded-lg min-w-10"
              >
                {day === 7 ? "7 (every day)" : day}
              </Button>
            ))}
          </div>
          {errors.days_per_week ? (
            <p className="text-xs text-destructive font-medium">
              {errors.days_per_week.message}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              Not used every day? A washing machine used only on weekends is 2 days.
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
              {safeDuty < 100 && `${safeDuty}% running time × `}
              {safeDays === 7
                ? `${DAYS_PER_MONTH} days`
                : `${Number(usageDaysPerMonth(safeDays).toFixed(1))} days (${safeDays} a week)`}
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
