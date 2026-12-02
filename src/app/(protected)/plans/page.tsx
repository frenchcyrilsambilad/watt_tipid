"use client";

import { Suspense, useState } from "react";
import { redirect, useRouter, useSearchParams } from "next/navigation";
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
  PREMIUM_PLAN_CODE,
  PlanCard,
  ReceiptHistory,
  useMySubscription,
} from "@/features/subscriptions";
import { CheckoutDialog } from "@/features/subscriptions/components/CheckoutDialog";
import { CheckoutStatusPanel } from "@/features/subscriptions/components/CheckoutStatusPanel";
import { PaymentModeNotice } from "@/features/subscriptions/components/PaymentModeNotice";
import { PremiumSample } from "@/features/subscriptions/components/PremiumSample";
import { useOpenCheckout } from "@/features/subscriptions/hooks/useCheckout";
import {
  CHECKOUT_ID_PATTERN,
  paidPlanAction,
  paymentModeOf,
  sellsThroughPayMongo,
} from "@/features/subscriptions/utils/checkout";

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

  // useSearchParams needs a Suspense boundary so the page can still be prerendered
  return (
    <Suspense fallback={<PlansSkeleton />}>
      <HouseholdPlans />
    </Suspense>
  );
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
  const [buying, setBuying] = useState<DemoPlan | null>(null);
  const router = useRouter();
  const params = useSearchParams();
  const mode = paymentModeOf(state);
  const paid = sellsThroughPayMongo(mode);
  const openCheckout = useOpenCheckout(paid);

  if (isLoading) return <PlansSkeleton />;
  if (error || !state) {
    return <ErrorScreen title="Couldn't load plans" onRetry={retry} homeHref="/dashboard" />;
  }

  const paidPlans = plans.filter((plan) => plan.code !== FREE_PLAN_CODE);
  // PayMongo returns to /plans?checkout=<id>; the cancel link adds &returned=cancel
  const returnedId = params.get("checkout");
  const returnedCheckout = returnedId && CHECKOUT_ID_PATTERN.test(returnedId) ? returnedId : null;
  const open = openCheckout.data ?? null;
  const shownCheckout = paid ? returnedCheckout ?? (open?.status === "pending" ? open.id : null) : null;
  const dismissCheckout = () => {
    router.replace("/plans");
    openCheckout.refetch();
  };
  const cancelMessage = cancelError ? getAxiosErrorMessage(cancelError) : null;
  const blockedReason =
    state.status === "active" && !state.access_enforced
      ? `Cancel your ${state.current_plan.name} demo plan first to try a different one.`
      : undefined;

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      <div className="flex flex-col gap-1 border-b border-border/40 pb-6">
        <h1 className="text-3xl font-extrabold tracking-tight">Plans</h1>
        <p className="text-sm text-muted-foreground">
          {paid
            ? "Compare Free, Standard and Premium. Each payment adds one month."
            : "Compare WattTipid plans and try one as a demo."}
        </p>
      </div>

      {paid ? <PaymentModeNotice mode={mode} /> : <DemoNotice enforced={state.access_enforced} />}

      {shownCheckout && (
        <CheckoutStatusPanel
          key={shownCheckout}
          checkoutId={shownCheckout}
          returned={shownCheckout === returnedCheckout}
          leftWithoutPaying={shownCheckout === returnedCheckout && params.get("returned") === "cancel"}
          onDismiss={dismissCheckout}
        />
      )}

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
          {plans.map((plan) => {
            const isCurrent = plan.code === state.current_plan.code;
            if (!paid) {
              return (
                <PlanCard
                  key={plan.code}
                  plan={plan}
                  isCurrent={isCurrent}
                  blockedReason={blockedReason}
                  onChoose={(selected) => {
                    resetActivate();
                    setChoosing(selected);
                  }}
                >
                  {plan.code === PREMIUM_PLAN_CODE && <PremiumSample />}
                </PlanCard>
              );
            }
            const action = paidPlanAction(plan, state, open?.status === "pending" ? open : null);
            return (
              <PlanCard
                key={plan.code}
                plan={plan}
                isCurrent={isCurrent}
                priceNote=""
                testMode={mode === "test"}
                actionLabel={action.label}
                blockedReason={action.blockedReason}
                onChoose={setBuying}
              >
                {plan.code === PREMIUM_PLAN_CODE && <PremiumSample />}
              </PlanCard>
            );
          })}
        </div>
      </section>

      {!paid && <ReceiptHistory />}

      {paid && (
        <CheckoutDialog
          plan={buying}
          mode={mode}
          renewing={buying !== null && state.status === "active" && buying.code === state.current_plan.code}
          onOpenChange={(isOpen) => !isOpen && setBuying(null)}
        />
      )}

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
