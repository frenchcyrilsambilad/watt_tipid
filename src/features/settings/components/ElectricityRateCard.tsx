"use client";

import { FC, ReactElement, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useCurrentRates, useUserSettings } from "@/features/energy";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { FormInput } from "@/shared/ui/FormInput";
import { FormSubmitButton } from "@/shared/ui/FormSubmitButton";
import { FormError } from "@/shared/ui/FormError";
import { getAxiosErrorMessage } from "@/shared/utils/error";
import { toast } from "react-toastify";
import { ReferenceSourceDetails } from "@/features/energy/components/ReferenceSourceDetails";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  electricityRateSchema,
  ElectricityRateInput,
} from "../schemas/settings.schema";

export const ElectricityRateCard: FC = (): ReactElement => {
  const {
    settings,
    isLoading: isLoadingSettings,
    error: settingsError,
    refetch: refetchSettings,
    updateSettings,
    isUpdating,
    updateError,
  } = useUserSettings();
  const { rates } = useCurrentRates();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<ElectricityRateInput>({
    resolver: zodResolver(electricityRateSchema),
    defaultValues: {
      electricityRatePhpKwh: settings?.electricity_rate_php_kwh || 0,
    },
  });

  useEffect(() => {
    if (settings) {
      setValue("electricityRatePhpKwh", settings.electricity_rate_php_kwh);
    }
  }, [settings, setValue]);

  const onSubmit = (data: ElectricityRateInput) => {
    updateSettings(
      { electricity_rate_php_kwh: data.electricityRatePhpKwh },
      {
        onSuccess: () => {
          toast.success("Electricity rate updated successfully!");
        },
      },
    );
  };

  const applyPublishedRate = (provider: string, rate: number) => {
    updateSettings(
      { electricity_rate_php_kwh: rate },
      {
        onSuccess: () => {
          toast.success(
            `Now using the ${provider} rate of ₱${rate.toFixed(2)}/kWh`,
          );
        },
      },
    );
  };

  const formatDate = (isoDate: string) =>
    new Date(`${isoDate}T00:00:00`).toLocaleDateString("en-PH", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

  const errorMessage = getAxiosErrorMessage(updateError);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Electricity Rate</CardTitle>
        <CardDescription>
          Adjust your electricity rate per kilowatt-hour (kWh) in Philippine
          Pesos (PHP).
        </CardDescription>
      </CardHeader>
      <CardContent>
        {settingsError ? (
          <div
            role="alert"
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm"
          >
            <span>
              We couldn&apos;t load your current rate. Check your connection and
              try again.
            </span>
            <Button
              type="button"
              variant="outline"
              onClick={() => refetchSettings()}
              className="shrink-0 rounded-xl"
            >
              Try again
            </Button>
          </div>
        ) : isLoadingSettings ? (
          <div
            role="status"
            aria-label="Loading your rate"
            className="space-y-3"
          >
            <Skeleton className="h-4 w-32 rounded-md" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-32 rounded-xl" />
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <FormError message={errorMessage} />

            <FormInput
              id="electricityRatePhpKwh"
              type="number"
              step="0.01"
              label="Rate (PHP/kWh)"
              placeholder="e.g. 14.89"
              disabled={isUpdating}
              error={errors.electricityRatePhpKwh?.message}
              {...register("electricityRatePhpKwh", { valueAsNumber: true })}
            />

            <div className="flex justify-end pt-2">
              <FormSubmitButton isLoading={isUpdating} loadingText="Saving...">
                Save Rate
              </FormSubmitButton>
            </div>
          </form>
        )}

        {rates.length > 0 && (
          <div className="mt-6 space-y-3 border-t pt-5">
            <div>
              <p className="text-sm font-semibold">Published rates</p>
              <p className="text-xs text-muted-foreground">
                Current rates from the WattTipid team. Check your latest bill if
                you&apos;re unsure which applies to you.
              </p>
            </div>
            <ul className="space-y-2">
              {rates.map((rate) => {
                const isInUse =
                  settings?.electricity_rate_php_kwh === rate.rate_php_per_kwh;
                return (
                  <li
                    key={rate.provider}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">
                        {rate.provider}{" "}
                        <span className="tabular-nums">
                          ₱{rate.rate_php_per_kwh.toFixed(2)}/kWh
                        </span>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Since {formatDate(rate.effective_from)}
                        {rate.notes ? ` · ${rate.notes}` : ""}
                      </p>
                      <ReferenceSourceDetails source={rate} audience="household" />
                    </div>
                    <button
                      type="button"
                      disabled={isUpdating || isInUse}
                      onClick={() =>
                        applyPublishedRate(rate.provider, rate.rate_php_per_kwh)
                      }
                      className="shrink-0 self-start sm:self-auto rounded-lg border border-primary/30 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/10 disabled:opacity-60 disabled:cursor-default cursor-pointer"
                    >
                      {isInUse ? "In use" : "Use this rate"}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
