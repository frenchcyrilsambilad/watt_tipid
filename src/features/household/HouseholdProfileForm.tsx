"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Home, Loader2 } from "lucide-react";
import { useAuthStore } from "@/features/authentication/store/auth.store";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormInput } from "@/shared/ui/FormInput";
import { Label } from "@/components/ui/label";
import {
  householdError, householdSchema, householdService, toFormValues,
  type HouseholdFormValues, type HouseholdResponse,
} from "./household";

const selectClass = "h-11 w-full min-w-0 rounded-md border border-primary/20 bg-background px-3 text-base sm:text-sm focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50";

/** Registration stores "Barangay, City"; start a new profile from it instead of asking again */
function fromRegistrationLocation(location: string | null | undefined): Partial<HouseholdFormValues> {
  const split = location?.lastIndexOf(", ") ?? -1;
  if (!location || split <= 0) return {};
  return { barangay: location.slice(0, split).trim(), city: location.slice(split + 2).trim() };
}

export function HouseholdProfileForm({ data, userId }: { data: HouseholdResponse; userId: string }) {
  const queryClient = useQueryClient();
  const [savedMessage, setSavedMessage] = useState("");
  const { register, handleSubmit, reset, control, formState: { errors, isDirty } } = useForm<HouseholdFormValues>({
    resolver: zodResolver(householdSchema),
    defaultValues: data.profile
      ? toFormValues(data.profile)
      : { ...toFormValues(null), ...fromRegistrationLocation(data.registration_location) },
  });
  const provider = useWatch({ control, name: "electricity_provider_id" });
  const homeType = useWatch({ control, name: "home_type" });
  const mutation = useMutation({
    mutationFn: householdService.save,
    onSuccess: (profile) => {
      queryClient.setQueryData<HouseholdResponse>(["householdProfile", userId], (previous) =>
        previous ? { ...previous, profile, registration_location: `${profile.barangay}, ${profile.city}` } : previous);
      const auth = useAuthStore.getState();
      if (auth.user?.id === userId) auth.setUser({ ...auth.user, barangay_city: `${profile.barangay}, ${profile.city}` });
      reset(toFormValues(profile));
      setSavedMessage("Your household profile has been saved.");
    },
  });

  const submit = (values: HouseholdFormValues) => {
    setSavedMessage("");
    mutation.mutate(values);
  };

  return (
    <Card className="rounded-2xl shadow-sm">
      <CardHeader className="border-b border-border/50">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2 text-lg"><Home className="size-5 text-primary" /> Household details</CardTitle>
          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            {data.profile ? "Profile saved" : "Set up your household"}
          </span>
        </div>
        <CardDescription>Tell us about your home. You can update these details whenever they change.</CardDescription>
      </CardHeader>
      <CardContent className="pt-6">
        {!data.profile && data.registration_location ? (
          <p className="mb-6 rounded-xl bg-muted/50 p-4 text-sm text-muted-foreground">
            We filled in the location you gave when registering (<span className="font-medium text-foreground">{data.registration_location}</span>). Check it, then add the rest.
          </p>
        ) : null}
        <form onSubmit={handleSubmit(submit)} noValidate className="space-y-6">
          <fieldset disabled={mutation.isPending} className="min-w-0 space-y-6 disabled:opacity-70">
            <legend className="sr-only">Household information</legend>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <FormInput id="barangay" label="Barangay" placeholder="e.g. Kalubihan" autoComplete="address-line2"
                maxLength={120} error={errors.barangay?.message} aria-invalid={!!errors.barangay} aria-describedby={errors.barangay ? "barangay-error" : undefined} {...register("barangay")} />
              <FormInput id="city" label="City or municipality" placeholder="e.g. Cebu City" autoComplete="address-level2"
                maxLength={120} error={errors.city?.message} aria-invalid={!!errors.city} aria-describedby={errors.city ? "city-error" : undefined} {...register("city")} />
              <div className="space-y-2">
                <Label htmlFor="home_type">Home type</Label>
                <select id="home_type" className={selectClass} aria-invalid={!!errors.home_type} aria-describedby={errors.home_type ? "home-type-error" : undefined} {...register("home_type")}>
                  {!homeType && <option value="" disabled hidden>Choose your home type</option>}
                  {data.home_types.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
                </select>
                {errors.home_type ? <p id="home-type-error" className="text-xs text-destructive">{errors.home_type.message}</p> : null}
              </div>
              <FormInput id="member_count" label="Household members" type="number" min={1} max={100} step={1} inputMode="numeric"
                placeholder="e.g. 4" error={errors.member_count?.message} aria-invalid={!!errors.member_count}
                aria-describedby={errors.member_count ? "member_count-error" : "members-help"} {...register("member_count")} />
            </div>
            <p id="members-help" className="text-xs text-muted-foreground">Count everyone who regularly lives in your home. Enter a whole number from 1 to 100.</p>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="electricity_provider_id">Electricity provider</Label>
                <select id="electricity_provider_id" className={selectClass} aria-invalid={!!errors.electricity_provider_id}
                  aria-describedby={`provider-help${errors.electricity_provider_id ? " provider-error" : ""}`} {...register("electricity_provider_id")}>
                  {!provider && <option value="" disabled hidden>Choose your electricity provider</option>}
                  {data.electricity_providers.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
                </select>
                {errors.electricity_provider_id ? <p id="provider-error" className="text-xs text-destructive">{errors.electricity_provider_id.message}</p> : null}
              </div>
              {provider === "other" ? (
                <FormInput id="electricity_provider_other_name" label="Provider name" placeholder="Enter the name shown on your bill" maxLength={160}
                  error={errors.electricity_provider_other_name?.message} aria-invalid={!!errors.electricity_provider_other_name}
                  aria-describedby={errors.electricity_provider_other_name ? "electricity_provider_other_name-error" : undefined} {...register("electricity_provider_other_name")} />
              ) : null}
            </div>
            <p id="provider-help" className="text-sm text-muted-foreground">
              Choose the company named on your bill. Manage your price per kWh in{" "}
              <Link href="/settings" className="font-medium underline underline-offset-2">Settings</Link>.
            </p>
          </fieldset>
          {mutation.isError ? <div role="alert" className="rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive">{householdError(mutation.error)}</div> : null}
          <div role="status" aria-live="polite" className="text-sm text-primary">
            {savedMessage && !isDirty ? <span className="flex items-center gap-2"><CheckCircle2 className="size-4 shrink-0" />{savedMessage}</span> : null}
          </div>
          <div className="flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">Only your signed-in account can view and edit this household profile.</p>
            <Button type="submit" disabled={mutation.isPending || (!!data.profile && !isDirty)} className="shrink-0 rounded-xl">
              {mutation.isPending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
              {mutation.isPending ? "Saving..." : "Save household profile"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
