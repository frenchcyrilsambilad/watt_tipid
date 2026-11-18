"use client";

import { useState } from "react";
import { BadgeCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import { cn } from "@/lib/utils";
import { STATUS_LABELS } from "../constants";
import { DemoCancelInput, SubscriptionState } from "../types";
import { formatCentavos, formatManilaDate } from "../utils/format";
import { DemoAttempt, getDemoAttempt, shouldRetainDemoRequest } from "../utils/demoAction";
import { paymentModeOf, sellsThroughPayMongo } from "../utils/checkout";

const STATUS_STYLES: Record<SubscriptionState["status"], string> = {
  free: "bg-muted text-muted-foreground",
  active: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  cancelled: "bg-muted text-muted-foreground",
  expired: "bg-amber-500/10 text-amber-800 dark:text-amber-200",
};

interface CurrentPlanCardProps {
  state: SubscriptionState;
  onCancel: (data: DemoCancelInput) => Promise<unknown>;
  isCancelling: boolean;
}

export function CurrentPlanCard({ state, onCancel, isCancelling }: Readonly<CurrentPlanCardProps>) {
  const [confirming, setConfirming] = useState(false);
  const [attempt, setAttempt] = useState<DemoAttempt<DemoCancelInput> | null>(null);
  const isActive = state.status === "active";
  const paid = sellsThroughPayMongo(paymentModeOf(state));

  const confirmCancellation = async () => {
    const confirmed = getDemoAttempt(attempt, state.subscription_id ?? "none", () => ({
      request_id: crypto.randomUUID(), expected_version: state.version, acknowledge_demo: true as const,
    }));
    setAttempt(confirmed);
    try {
      await onCancel(confirmed.input);
      setAttempt(null);
    } catch (error) {
      if (!shouldRetainDemoRequest(error)) setAttempt(null);
      // The hook displays the error. An uncertain result retains the receipt ID.
    }
  };

  return (
    <section className="rounded-2xl border bg-card p-5 shadow-xs space-y-3" aria-labelledby="current-plan-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <BadgeCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Your plan</p>
            <h2 id="current-plan-heading" className="text-xl font-bold">{state.current_plan.name}</h2>
          </div>
        </div>
        <span className={cn("rounded-full px-3 py-1 text-xs font-semibold", STATUS_STYLES[state.status])}>
          {STATUS_LABELS[state.status]}
        </span>
      </div>

      {paid ? (
        <p className="text-sm text-muted-foreground">
          {isActive ? (
            <>
              Paid through <strong className="text-foreground">{formatManilaDate(state.period_end, true)}</strong>.
              It doesn&apos;t renew by itself; buy another month to extend it.
            </>
          ) : state.status === "expired" ? (
            "Your paid month has ended. You're on Free until you buy another month."
          ) : (
            "You're on Free. Compare plans to see what a paid month unlocks."
          )}
        </p>
      ) : isActive ? (
        <p className="text-sm">
          Demo price {formatCentavos(state.current_plan.monthly_price_centavos)} / month · Ends{" "}
          <strong>{formatManilaDate(state.period_end, true)}</strong>. It won&apos;t renew by itself.
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">
          {state.status === "expired"
            ? state.period_end
              ? `Your last demo plan ended on ${formatManilaDate(state.period_end)}. You're on Free.`
              : "Your last demo plan has expired. You're on Free."
            : state.access_enforced ? "You're on Free. Compare plans to see what you can unlock."
              : "You're on Free. Every feature is currently available."}
        </p>
      )}

      {isActive && !paid && (
        <Button variant="outline" className="rounded-xl" disabled={isCancelling} onClick={() => setConfirming(true)}>
          {isCancelling ? "Cancelling…" : "Cancel demo plan"}
        </Button>
      )}

      <ConfirmationDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Cancel your demo plan?"
        description="You return to Free immediately. Your saved records remain available. This demo cancellation does not issue a refund."
        confirmText="Cancel demo plan"
        cancelText="Keep it"
        onConfirm={confirmCancellation}
      />
    </section>
  );
}
