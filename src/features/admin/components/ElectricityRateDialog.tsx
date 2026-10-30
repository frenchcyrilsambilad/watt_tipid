"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FormInput } from "@/shared/ui/FormInput";
import { FormError } from "@/shared/ui/FormError";
import { FormSubmitButton } from "@/shared/ui/FormSubmitButton";
import { toFormErrorText } from "../utils/errors";
import {
  AdminElectricityRate,
  ElectricityRateCreate,
  ElectricityRateUpdate,
} from "../types/reference.types";

const rateSchema = z.object({
  source_name: z.string().trim().max(160),
  source_url: z.string().trim().max(1000).refine((value) => !value || /^https?:\/\//i.test(value), "Use an http(s) source URL"),
  source_checked_on: z.string(),
  assumptions: z.string().trim().max(1000),
  provider: z.string().trim().min(1, "Provider is required").max(60),
  rate_php_per_kwh: z
    .number({ message: "Enter the rate" })
    .gt(0, "Rate must be more than ₱0")
    .max(100, "Rate must be ₱100/kWh or less"),
  effective_from: z.string().min(1, "Choose the date the rate starts"),
  notes: z.string().trim().max(300, "Notes must be 300 characters or fewer"),
});

type RateFormValues = z.infer<typeof rateSchema>;

interface ElectricityRateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rate?: AdminElectricityRate | null;
  providers: string[];
  isSubmitting: boolean;
  submitError: unknown;
  onCreate: (data: ElectricityRateCreate) => void;
  onUpdate: (id: string, data: ElectricityRateUpdate) => void;
}

export function ElectricityRateDialog({
  open,
  onOpenChange,
  rate,
  providers,
  isSubmitting,
  submitError,
  onCreate,
  onUpdate,
}: Readonly<ElectricityRateDialogProps>) {
  // Rates already in effect are history: only their notes can change
  const isLocked = Boolean(rate && rate.status !== "upcoming");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<RateFormValues>({ resolver: zodResolver(rateSchema) });

  useEffect(() => {
    if (open) {
      reset({
        provider: rate?.provider ?? providers[0] ?? "VECO",
        rate_php_per_kwh: rate?.rate_php_per_kwh ?? (undefined as unknown as number),
        effective_from: rate?.effective_from ?? "",
        notes: rate?.notes ?? "",
        source_name: rate?.source_name ?? "",
        source_url: rate?.source_url ?? "",
        source_checked_on: rate?.source_checked_on ?? "",
        assumptions: rate?.assumptions ?? "",
      });
    }
  }, [open, rate, providers, reset]);

  const onSubmit = (values: RateFormValues) => {
    if (!rate) {
      onCreate({ ...values, source_checked_on: values.source_checked_on || null });
    } else if (isLocked) {
      onUpdate(rate.id, { notes: values.notes, source_name: values.source_name, source_url: values.source_url, source_checked_on: values.source_checked_on || null, assumptions: values.assumptions });
    } else {
      onUpdate(rate.id, {
        rate_php_per_kwh: values.rate_php_per_kwh,
        effective_from: values.effective_from,
        notes: values.notes,
        source_name: values.source_name, source_url: values.source_url, source_checked_on: values.source_checked_on || null, assumptions: values.assumptions,
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{rate ? "Edit rate" : "Add rate"}</DialogTitle>
          <DialogDescription>
            {isLocked
              ? "This rate has already taken effect, so it's kept as history. You can correct notes and source details. For a new price, add a new rate."
              : "A new rate applies from its start date until the provider's next rate. Earlier rates are kept as history."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <FormError message={toFormErrorText(submitError)} />

          <FormInput
            id="rate-provider"
            label="Provider"
            placeholder="VECO"
            list="rate-provider-options"
            disabled={isSubmitting || Boolean(rate)}
            error={errors.provider?.message}
            {...register("provider")}
          />
          <datalist id="rate-provider-options">
            {providers.map((p) => (
              <option key={p} value={p} />
            ))}
          </datalist>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput
              id="rate-value"
              type="number"
              step="0.0001"
              label="Rate (PHP/kWh)"
              placeholder="12.50"
              disabled={isSubmitting || isLocked}
              error={errors.rate_php_per_kwh?.message}
              {...register("rate_php_per_kwh", { valueAsNumber: true })}
            />
            <FormInput
              id="rate-effective-from"
              type="date"
              label="Effective from"
              disabled={isSubmitting || isLocked}
              error={errors.effective_from?.message}
              {...register("effective_from")}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="rate-notes">Notes (optional)</Label>
            <Textarea
              id="rate-notes"
              rows={3}
              placeholder="Source, e.g. VECO rate advisory for October 2026"
              disabled={isSubmitting}
              className="rounded-md border-primary/20"
              {...register("notes")}
            />
            {errors.notes && <p className="text-xs text-red-500">{errors.notes.message}</p>}
          </div>


          <fieldset className="space-y-3 rounded-xl border p-3">
            <legend className="px-1 text-sm font-semibold">Source and assumptions</legend>
            <p className="text-xs text-muted-foreground">Record the exact model label, manufacturer specification or official utility advisory. A citation is not an automatic accuracy guarantee. Leave unknown details blank.</p>
            <FormInput id="rate-source-name" label="Source name / model" disabled={isSubmitting} error={errors.source_name?.message} {...register("source_name")} />
            <FormInput id="rate-source-url" label="Source URL" type="url" disabled={isSubmitting} error={errors.source_url?.message} {...register("source_url")} />
            <FormInput id="rate-source-date" label="Source reviewed on" type="date" disabled={isSubmitting} error={errors.source_checked_on?.message} {...register("source_checked_on")} />
            <FormInput id="rate-assumptions" label="Usage assumptions / limitations" disabled={isSubmitting} error={errors.assumptions?.message} {...register("assumptions")} />
          </fieldset>
          <FormSubmitButton isLoading={isSubmitting} loadingText="Saving..." className="py-6">
            {rate ? "Save changes" : "Add rate"}
          </FormSubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
