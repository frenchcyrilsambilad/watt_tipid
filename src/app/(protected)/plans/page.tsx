"use client";

import { useState } from "react";
import { redirect } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthStore } from "@/features/authentication/store/auth.store";
import { ErrorScreen } from "@/shared/ui/ErrorScreen";
import { FormError } from "@/shared/ui/FormError";
import { getAxiosErrorMessage } from "@/shared/utils/error";
import {
  ActivatePlanDialog,
  CurrentPlanCard,
  DemoNotice,
  DemoPlan,
  FREE_PLAN_CODE,
  PlanCard,
  ReceiptHistory,
  useMySubscription,
} from "@/features/subscriptions";

function PlansSkeleton() {
  return (
    <div className="space-y-6 max-w-6xl mx-auto" role="status" aria-label="Loading plans">
      <Skeleton className="h-10 w-48" />
      <Skeleton className="h-16 w-full rounded-xl" />
      <Skeleton className="h-28 w-full rounded-2xl" />
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => <Skeleton key={i} className="h-96 rounded-2xl" />)}
      </div>
    </div>
  );
}

export default function PlansPage() {
  const role = useAuthStore((store) => store.user?.role);
  if (role === "admin") redirect("/admin/plans");

  return <HouseholdPlans />;
}

function HouseholdPlans() {
  const {
    plans,
    state,
    isLoading,
    error,
    retry,
    activate,
    isActivating,
    resetActivate,
    cancel,
    isCancelling,
    cancelError,
  } = useMySubscription();
  const [choosing, setChoosing] = useState<DemoPlan | null>(null);

  if (isLoading) return <PlansSkeleton />;
  if (error || !state) {
    return <ErrorScreen title="Couldn't load plans" onRetry={retry} homeHref="/dashboard" />;
  }

  const paidPlans = plans.filter((plan) => plan.code !== FREE_PLAN_CODE);
  const cancelMessage = cancelError ? getAxiosErrorMessage(cancelError) : null;
  const blockedReason =
    state.status === "active" && !state.access_enforced
      ? `Cancel your ${state.current_plan.name} demo plan first to try a different one.`
      : undefined;

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      <div className="flex flex-col gap-1 border-b border-border/40 pb-6">
        <h1 className="text-3xl font-extrabold tracking-tight">Plans</h1>
        <p className="text-sm text-muted-foreground">Compare WattTipid plans and try one as a demo.</p>
      </div>

      <DemoNotice enforced={state.access_enforced} />

      <CurrentPlanCard state={state} onCancel={cancel} isCancelling={isCancelling} />
      {cancelError && (
        <FormError message={typeof cancelMessage === "string" ? cancelMessage : "Couldn't cancel the demo plan. Reload and try again."} />
      )}

      <section className="space-y-3" aria-labelledby="compare-heading">
        <h2 id="compare-heading" className="text-xl font-bold">Compare plans</h2>
        {paidPlans.length === 0 && (
          <p className="text-sm text-muted-foreground">
            No additional demo plans are available yet.
          </p>
        )}
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {plans.map((plan) => (
            <PlanCard
              key={plan.code}
              plan={plan}
              isCurrent={plan.code === state.current_plan.code}
              blockedReason={blockedReason}
              onChoose={(selected) => {
                resetActivate();
                setChoosing(selected);
              }}
            />
          ))}
        </div>
      </section>

      <ReceiptHistory />

      <ActivatePlanDialog
        plan={choosing}
        stateVersion={state.version}
        onOpenChange={(open) => !open && setChoosing(null)}
        onActivate={activate}
        isActivating={isActivating}
      />
    </div>
  );
}
