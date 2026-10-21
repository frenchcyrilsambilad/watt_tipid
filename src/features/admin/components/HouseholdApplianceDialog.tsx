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
import { ApplianceResponse, ApplianceUpdate } from "@/features/energy/types/types";
import { toFormErrorText } from "../utils/errors";

const applianceEditSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  category: z.enum(CATEGORIES),
  wattage_watts: z.number({ message: "Enter the wattage" }).gt(0, "Wattage must be more than 0"),
  daily_usage_hours: z
    .number({ message: "Enter the daily hours" })
    .gt(0, "Hours must be more than 0")
    .max(24, "A day has 24 hours"),
});

type ApplianceEditValues = z.infer<typeof applianceEditSchema>;

const CATEGORY_OPTIONS = CATEGORIES.map((c) => ({ value: c, label: c }));

interface HouseholdApplianceDialogProps {
  appliance: ApplianceResponse | null;
  onOpenChange: (open: boolean) => void;
  isSubmitting: boolean;
  submitError: unknown;
  onSubmit: (applianceId: string, data: ApplianceUpdate) => void;
}

export function HouseholdApplianceDialog({
  appliance,
  onOpenChange,
  isSubmitting,
  submitError,
  onSubmit,
}: Readonly<HouseholdApplianceDialogProps>) {
  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<ApplianceEditValues>({ resolver: zodResolver(applianceEditSchema) });

  const category = useWatch({ control, name: "category" });

  useEffect(() => {
    if (appliance) {
      reset({
        name: appliance.name,
        category: CATEGORIES.includes(appliance.category as ApplianceEditValues["category"])
          ? (appliance.category as ApplianceEditValues["category"])
          : "Other",
        wattage_watts: appliance.wattage_watts,
        daily_usage_hours: appliance.daily_usage_hours,
      });
    }
  }, [appliance, reset]);

  return (
    <Dialog open={appliance !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Correct appliance</DialogTitle>
          <DialogDescription>
            Changes apply to this household only. If wattage or hours change, the
            household&apos;s saving tips for this appliance are marked out of date.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit((values) => appliance && onSubmit(appliance.id, values))}
          className="space-y-4"
        >
          <FormError message={toFormErrorText(submitError)} />

          <FormInput
            id="household-appliance-name"
            label="Name"
            disabled={isSubmitting}
            error={errors.name?.message}
            {...register("name")}
          />
          <FormSelect
            id="household-appliance-category"
            label="Category"
            options={CATEGORY_OPTIONS}
            value={category}
            disabled={isSubmitting}
            {...register("category")}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput
              id="household-appliance-wattage"
              type="number"
              step="any"
              label="Wattage (W)"
              disabled={isSubmitting}
              error={errors.wattage_watts?.message}
              {...register("wattage_watts", { valueAsNumber: true })}
            />
            <FormInput
              id="household-appliance-hours"
              type="number"
              step="any"
              label="Use (hrs/day)"
              disabled={isSubmitting}
              error={errors.daily_usage_hours?.message}
              {...register("daily_usage_hours", { valueAsNumber: true })}
            />
          </div>
          <FormSubmitButton isLoading={isSubmitting} loadingText="Saving..." className="py-6">
            Save correction
          </FormSubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
