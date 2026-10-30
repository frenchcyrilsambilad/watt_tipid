"use client";

import { useState } from "react";
import { BadgeCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import { cn } from "@/lib/utils";
import { STATUS_LABELS } from "../constants";
import { DemoCancelInput, SubscriptionState } from "../types";
import { formatCentavos, formatManilaDate } from "../utils/format";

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
  const isActive = state.status === "active";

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

      {isActive ? (
        <p className="text-sm">
          Demo price {formatCentavos(state.current_plan.monthly_price_centavos)} / month · Ends{" "}
          <strong>{formatManilaDate(state.period_end, true)}</strong>. It won&apos;t renew by itself.
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">
          {state.status === "expired"
            ? `Your last demo plan ended on ${formatManilaDate(state.period_end)}. You're on Free.`
            : "You're on Free. Every feature is still available."}
        </p>
      )}

      {isActive && (
        <Button variant="outline" className="rounded-xl" disabled={isCancelling} onClick={() => setConfirming(true)}>
          {isCancelling ? "Cancelling…" : "Cancel demo plan"}
        </Button>
      )}

      <ConfirmationDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Cancel your demo plan?"
        description="It ends right away and you return to Free. This is a demo: no refund is simulated and no money moves."
        confirmText="Cancel demo plan"
        cancelText="Keep it"
        onConfirm={() =>
          onCancel({ request_id: crypto.randomUUID(), expected_version: state.version, acknowledge_demo: true }).catch(() => {
            // The hook's error state shows the message on the page
          })
        }
      />
    </section>
  );
}
