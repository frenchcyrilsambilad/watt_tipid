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
import { FormInput } from "@/shared/ui/FormInput";
import { FormError } from "@/shared/ui/FormError";
import { FormSubmitButton } from "@/shared/ui/FormSubmitButton";
import { toFormErrorText } from "@/features/admin/utils/errors";
import { ALL_FEATURES, FEATURE_LABELS } from "../constants";
import { DemoPlan, PlanFeature, PlanFields } from "../types";
import { pesosToCentavos } from "../utils/format";

const planSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^[a-z][a-z0-9-]{1,39}$/, "2–40 lowercase letters, numbers or dashes, starting with a letter"),
  name: z.string().trim().min(1, "Name is required").max(60),
  description: z.string().trim().max(500),
  monthly_price_pesos: z
    .number({ message: "Enter a demo price" })
    .min(0, "Price can't be negative")
    .max(1000000)
    .refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6, "Use at most 2 decimal places"),
  appliance_limit: z
    .number()
    .int("Use a whole number")
    .min(1)
    .max(10000)
    .optional()
    .or(z.nan().transform(() => undefined)),
  included_features: z.array(z.enum(ALL_FEATURES as [PlanFeature, ...PlanFeature[]])),
  is_published: z.boolean(),
});

type PlanFormValues = z.infer<typeof planSchema>;

interface PlanFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The plan being edited, or null to create one */
  plan: DemoPlan | null;
  onSubmit: (values: PlanFields & { code: string }, existing: DemoPlan | null) => Promise<unknown>;
  isSubmitting: boolean;
  submitError: unknown;
}

export function PlanFormDialog({
  open,
  onOpenChange,
  plan,
  onSubmit,
  isSubmitting,
  submitError,
}: Readonly<PlanFormDialogProps>) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PlanFormValues>({ resolver: zodResolver(planSchema) });

  useEffect(() => {
    if (open) {
      reset({
        code: plan?.code ?? "",
        name: plan?.name ?? "",
        description: plan?.description ?? "",
        monthly_price_pesos: plan ? plan.monthly_price_centavos / 100 : (undefined as unknown as number),
        appliance_limit: plan?.appliance_limit ?? undefined,
        included_features: plan?.included_features ?? [],
        is_published: plan?.is_published ?? false,
      });
    }
  }, [open, plan, reset]);

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit(
        {
          code: values.code,
          name: values.name,
          description: values.description,
          monthly_price_centavos: pesosToCentavos(values.monthly_price_pesos),
          appliance_limit: values.appliance_limit ?? null,
          included_features: values.included_features,
          is_published: values.is_published,
        },
        plan,
      );
      onOpenChange(false);
    } catch {
      // Keep the admin's edits; the error shows above the form
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{plan ? `Edit ${plan.name}` : "Add demo plan"}</DialogTitle>
          <DialogDescription>
            Demo only: households see a simulated price and no money is charged. Limits are shown
            for comparison and are not enforced yet.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4">
          <FormError message={toFormErrorText(submitError)} />
          {plan && submitError != null && (
            <p className="text-xs text-muted-foreground">
              If someone else changed this plan, close this window to load the latest version, then
              reapply your changes.
            </p>
          )}

          <FormInput
            id="plan-code"
            label="Plan code"
            placeholder="sample-plus"
            disabled={isSubmitting || plan !== null}
            error={errors.code?.message}
            {...register("code")}
          />
          <FormInput
            id="plan-name"
            label="Name"
            placeholder="Sample Plus"
            disabled={isSubmitting}
            error={errors.name?.message}
            {...register("name")}
          />
          <FormInput
            id="plan-description"
            label="Short description (optional)"
            disabled={isSubmitting}
            error={errors.description?.message}
            {...register("description")}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput
              id="plan-price"
              type="number"
              step="0.01"
              min="0"
              label="Demo price per month (₱)"
              placeholder="0.00"
              disabled={isSubmitting}
              error={errors.monthly_price_pesos?.message}
              {...register("monthly_price_pesos", { valueAsNumber: true })}
            />
            <FormInput
              id="plan-limit"
              type="number"
              step="1"
              min="1"
              label="Appliance records (optional)"
              placeholder="No limit"
              disabled={isSubmitting}
              error={errors.appliance_limit?.message}
              {...register("appliance_limit", { valueAsNumber: true })}
            />
          </div>

          <fieldset className="space-y-2 rounded-xl border p-3">
            <legend className="px-1 text-sm font-semibold">Shown as included</legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ALL_FEATURES.map((feature) => (
                <label key={feature} className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    value={feature}
                    className="h-4 w-4 accent-primary cursor-pointer"
                    disabled={isSubmitting}
                    {...register("included_features")}
                  />
                  {FEATURE_LABELS[feature]}
                </label>
              ))}
            </div>
          </fieldset>

          <label
            htmlFor="plan-published"
            className="flex items-center gap-3 rounded-md border border-primary/20 bg-muted px-3 py-2.5 text-sm cursor-pointer"
          >
            <input
              id="plan-published"
              type="checkbox"
              className="h-4 w-4 accent-primary cursor-pointer"
              disabled={isSubmitting}
              {...register("is_published")}
            />
            Published — households can see and try it
          </label>

          <FormSubmitButton isLoading={isSubmitting} loadingText="Saving..." className="py-6">
            {plan ? "Save changes" : "Add plan"}
          </FormSubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
