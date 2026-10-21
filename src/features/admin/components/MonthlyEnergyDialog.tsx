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
import { formatMonthWithYear } from "@/shared/utils/date";
import { toFormErrorText } from "../utils/errors";
import { MonthlyEnergyRecord, MonthlyEnergyUpdate } from "../types/reference.types";

const monthSchema = z.object({
  kwh: z.number({ message: "Enter the kWh used" }).gt(0, "kWh must be more than 0"),
  // Empty means "recalculate from the month's rate"
  cost_php: z.number().gt(0, "Amount must be more than ₱0").optional(),
});

type MonthFormValues = z.infer<typeof monthSchema>;

interface MonthlyEnergyDialogProps {
  record: MonthlyEnergyRecord | null;
  fallbackRate: number;
  onOpenChange: (open: boolean) => void;
  isSubmitting: boolean;
  submitError: unknown;
  onSubmit: (month: string, data: MonthlyEnergyUpdate) => void;
}

export function MonthlyEnergyDialog({
  record,
  fallbackRate,
  onOpenChange,
  isSubmitting,
  submitError,
  onSubmit,
}: Readonly<MonthlyEnergyDialogProps>) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<MonthFormValues>({ resolver: zodResolver(monthSchema) });

  useEffect(() => {
    if (record) {
      reset({ kwh: record.kwh, cost_php: record.cost_php });
    }
  }, [record, reset]);

  const rate = record?.rate_php_kwh ?? fallbackRate;

  return (
    <Dialog open={record !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            Correct {record ? formatMonthWithYear(record.month) : ""} bill
          </DialogTitle>
          <DialogDescription>
            The household and month stay the same. Leave the amount empty to
            recalculate it at this month&apos;s rate of ₱{rate.toFixed(2)}/kWh.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit((values) => record && onSubmit(record.month, values))}
          className="space-y-4"
        >
          <FormError message={toFormErrorText(submitError)} />

          <FormInput
            id="month-kwh"
            type="number"
            step="any"
            label="Energy used (kWh)"
            disabled={isSubmitting}
            error={errors.kwh?.message}
            {...register("kwh", { valueAsNumber: true })}
          />
          <FormInput
            id="month-cost"
            type="number"
            step="0.01"
            label="Bill amount (PHP)"
            placeholder="Recalculate from rate"
            disabled={isSubmitting}
            error={errors.cost_php?.message}
            {...register("cost_php", {
              setValueAs: (value: string) => (value === "" ? undefined : Number(value)),
            })}
          />

          <FormSubmitButton isLoading={isSubmitting} loadingText="Saving..." className="py-6">
            Save correction
          </FormSubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
