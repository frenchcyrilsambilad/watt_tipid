"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FormError } from "@/shared/ui/FormError";
import { getAxiosErrorMessage } from "@/shared/utils/error";
import { DemoActivationInput, DemoPlan, DemoReceipt } from "../types";
import { formatCentavos } from "../utils/format";
import { DemoAttempt, getDemoAttempt, shouldRetainDemoRequest } from "../utils/demoAction";

interface ActivatePlanDialogProps {
  plan: DemoPlan | null;
  stateVersion: number;
  onOpenChange: (open: boolean) => void;
  onActivate: (data: DemoActivationInput) => Promise<DemoReceipt>;
  isActivating: boolean;
}

export function ActivatePlanDialog({
  plan,
  stateVersion,
  onOpenChange,
  onActivate,
  isActivating,
}: Readonly<ActivatePlanDialogProps>) {
  return (
    <Dialog open={plan !== null} onOpenChange={(open) => { if (!isActivating) onOpenChange(open); }}>
      <DialogContent className="sm:max-w-md">
        {/* Remount per plan so the acknowledgement and request ID start fresh */}
        {plan && (
          <ActivateForm
            key={`${plan.code}@${plan.version}`}
            plan={plan}
            stateVersion={stateVersion}
            onDone={() => onOpenChange(false)}
            onActivate={onActivate}
            isActivating={isActivating}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function ActivateForm({
  plan,
  stateVersion,
  onDone,
  onActivate,
  isActivating,
}: Readonly<{
  plan: DemoPlan;
  stateVersion: number;
  onDone: () => void;
  onActivate: ActivatePlanDialogProps["onActivate"];
  isActivating: boolean;
}>) {
  const [acknowledged, setAcknowledged] = useState(false);
  // One user-confirmed action = one request ID. A dropped connection retries
  // with the same ID so the server can't record a second simulated charge.
  const [attempt, setAttempt] = useState<DemoAttempt<DemoActivationInput> | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    const confirmed = getDemoAttempt(attempt, `${plan.code}@${plan.version}`, () => ({
      request_id: crypto.randomUUID(), expected_version: stateVersion,
      plan_code: plan.code, expected_plan_version: plan.version, acknowledge_demo: true as const,
    }));
    setAttempt(confirmed);
    try {
      await onActivate(confirmed.input);
      onDone();
    } catch (err) {
      if (shouldRetainDemoRequest(err)) {
        setError("We couldn't confirm the result. Press the button again to retry the same request; the simulated receipt won't be duplicated.");
        return;
      }
      // The server answered (e.g. the price changed): review before a new action
      setAttempt(null);
      setAcknowledged(false);
      const message = getAxiosErrorMessage(err);
      setError(
        `${typeof message === "string" ? message : "Couldn't activate the demo plan."} Close this window to see the latest plans and try again.`,
      );
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>Activate {plan.name} (demo)</DialogTitle>
        <DialogDescription>Check the details below. This is a demonstration — no real payment.</DialogDescription>
      </DialogHeader>

      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-xl border bg-muted/30 p-4 text-sm">
        <dt className="text-muted-foreground">Simulated charge</dt>
        <dd className="font-semibold tabular-nums">{formatCentavos(plan.monthly_price_centavos)}</dd>
        <dt className="text-muted-foreground">Period</dt>
        <dd>One calendar month from now (Philippine time)</dd>
        <dt className="text-muted-foreground">Renewal</dt>
        <dd>Doesn&apos;t renew by itself. Activate again after it ends.</dd>
        <dt className="text-muted-foreground">Cancelling</dt>
        <dd>Ends the plan right away. No refund is simulated.</dd>
        {plan.access_enforced && (
          <>
            <dt className="text-muted-foreground">Plan access</dt>
            <dd>Applies immediately. Switching replaces your current demo plan and starts a new month.</dd>
          </>
        )}
      </dl>

      <label className="flex items-start gap-3 rounded-md border border-primary/20 bg-muted px-3 py-2.5 text-sm cursor-pointer">
        <input
          type="checkbox"
          className="h-4 w-4 mt-0.5 accent-primary cursor-pointer"
          checked={acknowledged}
          disabled={isActivating}
          onChange={(e) => setAcknowledged(e.target.checked)}
        />
        I understand this is a demo and no money is charged.
      </label>

      <FormError message={error} />

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={onDone} disabled={isActivating}>
          Cancel
        </Button>
        <Button onClick={submit} disabled={!acknowledged || isActivating}>
          {isActivating ? "Activating…" : "Activate demo plan — no real payment"}
        </Button>
      </div>
    </>
  );
}
