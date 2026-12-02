"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FormError } from "@/shared/ui/FormError";
import { useCheckoutActions } from "../hooks/useCheckout";
import type { CheckoutInput, DemoPlan } from "../types";
import { formatCentavos } from "../utils/format";
import { DemoAttempt, getDemoAttempt } from "../utils/demoAction";
import {
  describeCheckoutError,
  isPayMongoCheckoutUrl,
  shouldRetainCheckoutRequest,
} from "../utils/checkout";
import { TestModeBadge, usePaymentSimulator } from "./PaymentModeNotice";

interface CheckoutDialogProps {
  plan: DemoPlan | null;
  mode: "test" | "live";
  /** True when this adds a month to the plan that's already active */
  renewing: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CheckoutDialog({ plan, mode, renewing, onOpenChange }: Readonly<CheckoutDialogProps>) {
  // Closing mid-request would lose the result, so the dialog stays open while busy
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={plan !== null} onOpenChange={(open) => { if (!busy) onOpenChange(open); }}>
      <DialogContent className="sm:max-w-md">
        {/* Remount per plan so each Buy action gets its own request ID */}
        {plan && (
          <CheckoutForm
            key={`${plan.code}@${plan.version}`}
            plan={plan}
            mode={mode}
            renewing={renewing}
            onBusyChange={setBusy}
            onDone={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function CheckoutForm({
  plan,
  mode,
  renewing,
  onBusyChange,
  onDone,
}: Readonly<{
  plan: DemoPlan;
  mode: "test" | "live";
  renewing: boolean;
  onBusyChange: (busy: boolean) => void;
  onDone: () => void;
}>) {
  const router = useRouter();
  const { start, isStarting } = useCheckoutActions();
  // One Buy action = one request ID, reused if the connection drops, so it can't open two checkouts
  const [attempt, setAttempt] = useState<DemoAttempt<CheckoutInput> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);

  const submit = async () => {
    setError(null);
    const confirmed = getDemoAttempt(attempt, `${plan.code}@${plan.version}`, () => ({
      plan_code: plan.code, expected_plan_version: plan.version, request_id: crypto.randomUUID(),
    }));
    setAttempt(confirmed);
    try {
      const session = await start(confirmed.input);
      if (session.status === "pending" && isPayMongoCheckoutUrl(session.checkout_url)) {
        setLeaving(true);
        window.location.assign(session.checkout_url);
        return;
      }
      // Not payable right now (still being set up, or closed): show its status on Plans
      onDone();
      router.replace(`/plans?checkout=${encodeURIComponent(session.id)}`);
    } catch (err) {
      if (!shouldRetainCheckoutRequest(err)) setAttempt(null);
      setError(describeCheckoutError(err));
    }
  };

  const busy = isStarting || leaving;
  const simulated = usePaymentSimulator();
  const gateway = simulated ? "the test checkout" : "PayMongo";
  useEffect(() => onBusyChange(busy), [busy, onBusyChange]);

  return (
    <>
      <DialogHeader>
        <DialogTitle>{renewing ? `Add 1 month of ${plan.name}` : `Buy 1 month of ${plan.name}`}</DialogTitle>
        <DialogDescription>
          {simulated
            ? "You'll pay on WattTipid's simulated PayMongo checkout page."
            : "You'll pay on PayMongo's secure checkout page."}
        </DialogDescription>
      </DialogHeader>

      {mode === "test" && (
        <p className="flex flex-wrap items-center gap-2 text-sm">
          <TestModeBadge />
          <span className="text-muted-foreground">
            {simulated ? "Use one of the listed test cards." : "Use a PayMongo test card."} No real money is charged.
          </span>
        </p>
      )}

      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-xl border bg-muted/30 p-4 text-sm">
        <dt className="text-muted-foreground">Price</dt>
        <dd className="font-semibold tabular-nums">{formatCentavos(plan.monthly_price_centavos)} for 1 month</dd>
        <dt className="text-muted-foreground">Starts</dt>
        <dd>
          {renewing
            ? "Adds one month after your current period ends."
            : plan.code === "premium"
              ? "As soon as the server confirms the payment. Any time left is kept."
              : "As soon as the server confirms the payment."}
        </dd>
        <dt className="text-muted-foreground">Renewal</dt>
        <dd>Doesn&apos;t renew by itself. Buy another month when you need it.</dd>
      </dl>

      <FormError message={error} />

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={onDone} disabled={busy}>
          Not now
        </Button>
        <Button onClick={submit} disabled={busy} className="gap-2">
          {leaving ? `Opening ${gateway}…` : isStarting ? "Starting checkout…" : simulated ? "Continue to test checkout" : "Continue to PayMongo"}
          {!busy && <ExternalLink className="size-4" aria-hidden />}
        </Button>
      </div>
    </>
  );
}
