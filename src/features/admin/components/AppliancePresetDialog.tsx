"use client";

import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FormInput } from "@/shared/ui/FormInput";
import { FormSelect } from "@/shared/ui/FormSelect";
import { FormError } from "@/shared/ui/FormError";
import { FormSubmitButton } from "@/shared/ui/FormSubmitButton";
import { CATEGORIES } from "@/features/energy/schemas/appliance.schema";
import { toFormErrorText } from "../utils/errors";
import { AdminAppliancePreset, AppliancePresetInput } from "../types/reference.types";

const presetSchema = z.object({
  source_name: z.string().trim().max(160),
  source_url: z.string().trim().max(1000).refine((value) => !value || /^https?:\/\//i.test(value), "Use an http(s) source URL"),
  source_checked_on: z.string(),
  assumptions: z.string().trim().max(1000),
  name: z.string().trim().min(1, "Name is required").max(80, "Name must be 80 characters or fewer"),
  category: z.enum(CATEGORIES),
  wattage_watts: z
    .number({ message: "Enter the wattage" })
    .gt(0, "Wattage must be more than 0")
    .max(10000, "Wattage must be 10,000 W or less"),
  daily_usage_hours: z
    .number({ message: "Enter the daily hours" })
    .gt(0, "Hours must be more than 0")
    .max(24, "A day has 24 hours"),
  is_active: z.boolean(),
});

type PresetFormValues = z.infer<typeof presetSchema>;

const CATEGORY_OPTIONS = CATEGORIES.map((c) => ({ value: c, label: c }));

interface AppliancePresetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preset?: AdminAppliancePreset | null;
  isSubmitting: boolean;
  submitError: unknown;
  onSubmit: (data: AppliancePresetInput, presetId?: string) => void;
}

export function AppliancePresetDialog({
  open,
  onOpenChange,
  preset,
  isSubmitting,
  submitError,
  onSubmit,
}: Readonly<AppliancePresetDialogProps>) {
  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<PresetFormValues>({ resolver: zodResolver(presetSchema) });

  const [category, wattage, hours] = useWatch({
    control,
    name: ["category", "wattage_watts", "daily_usage_hours"],
  });
  const monthlyKwh = ((Number(wattage) || 0) * (Number(hours) || 0) * 30) / 1000;

  useEffect(() => {
    if (open) {
      reset({
        name: preset?.name ?? "",
        category: (preset?.category as PresetFormValues["category"]) ?? "Cooling",
        wattage_watts: preset?.wattage_watts ?? (undefined as unknown as number),
        daily_usage_hours: preset?.daily_usage_hours ?? (undefined as unknown as number),
        is_active: preset?.is_active ?? true,
        source_name: preset?.source_name ?? "",
        source_url: preset?.source_url ?? "",
        source_checked_on: preset?.source_checked_on ?? "",
        assumptions: preset?.assumptions ?? "",
      });
    }
  }, [open, preset, reset]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{preset ? "Edit common appliance" : "Add common appliance"}</DialogTitle>
          <DialogDescription>
            Households can pick this when adding an appliance. Use typical values
            for a Filipino home; households can still adjust them.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit((values) => onSubmit({ ...values, source_checked_on: values.source_checked_on || null }, preset?.id))}
          className="space-y-4"
        >
          <FormError message={toFormErrorText(submitError)} />

          <FormInput
            id="preset-name"
            label="Name"
            placeholder="Inverter aircon 1HP"
            disabled={isSubmitting}
            error={errors.name?.message}
            {...register("name")}
          />

          <FormSelect
            id="preset-category"
            label="Category"
            options={CATEGORY_OPTIONS}
            value={category}
            disabled={isSubmitting}
            error={errors.category?.message}
            {...register("category")}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput
              id="preset-wattage"
              type="number"
              step="any"
              label="Typical wattage (W)"
              placeholder="1000"
              disabled={isSubmitting}
              error={errors.wattage_watts?.message}
              {...register("wattage_watts", { valueAsNumber: true })}
            />
            <FormInput
              id="preset-hours"
              type="number"
              step="any"
              label="Typical use (hrs/day)"
              placeholder="8"
              disabled={isSubmitting}
              error={errors.daily_usage_hours?.message}
              {...register("daily_usage_hours", { valueAsNumber: true })}
            />
          </div>

          <p className="text-sm text-muted-foreground">
            About{" "}
            <span className="font-semibold text-foreground tabular-nums">
              {monthlyKwh.toFixed(1)} kWh
            </span>{" "}
            a month.
          </p>

          <label
            htmlFor="preset-active"
            className="flex items-center gap-3 rounded-md border border-primary/20 bg-muted px-3 py-2.5 text-sm cursor-pointer"
          >
            <input
              id="preset-active"
              type="checkbox"
              className="h-4 w-4 accent-primary cursor-pointer"
              disabled={isSubmitting}
              {...register("is_active")}
            />
            Available to households
          </label>


          <fieldset className="space-y-3 rounded-xl border p-3">
            <legend className="px-1 text-sm font-semibold">Source and assumptions</legend>
            <p className="text-xs text-muted-foreground">Record the exact model label, manufacturer specification or official utility advisory. A citation is not an automatic accuracy guarantee. Leave unknown details blank.</p>
            <FormInput id="preset-source-name" label="Source name / model" disabled={isSubmitting} error={errors.source_name?.message} {...register("source_name")} />
            <FormInput id="preset-source-url" label="Source URL" type="url" disabled={isSubmitting} error={errors.source_url?.message} {...register("source_url")} />
            <FormInput id="preset-source-date" label="Source reviewed on" type="date" disabled={isSubmitting} error={errors.source_checked_on?.message} {...register("source_checked_on")} />
            <FormInput id="preset-assumptions" label="Usage assumptions / limitations" disabled={isSubmitting} error={errors.assumptions?.message} {...register("assumptions")} />
          </fieldset>
          <FormSubmitButton isLoading={isSubmitting} loadingText="Saving..." className="py-6">
            {preset ? "Save changes" : "Add appliance"}
          </FormSubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
