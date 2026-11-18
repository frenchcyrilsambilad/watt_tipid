"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, CircleSlash, ExternalLink, Loader2, XCircle } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { FormError } from "@/shared/ui/FormError";
import { cn } from "@/lib/utils";
import { useCheckoutActions, useCheckoutSession, useRefreshAccess } from "../hooks/useCheckout";
import type { CheckoutSession } from "../types";
import { checkoutCopy, describeCheckoutError, isPayMongoCheckoutUrl } from "../utils/checkout";
import { TestModeBadge } from "./PaymentModeNotice";

const TONES = {
  info: { box: "border-sky-500/30 bg-sky-500/10", Icon: Loader2, icon: "text-sky-700 dark:text-sky-300 animate-spin motion-reduce:animate-none" },
  success: { box: "border-emerald-500/30 bg-emerald-500/10", Icon: CheckCircle2, icon: "text-emerald-700 dark:text-emerald-300" },
  error: { box: "border-destructive/30 bg-destructive/5", Icon: XCircle, icon: "text-destructive" },
  neutral: { box: "border-border bg-muted/40", Icon: CircleSlash, icon: "text-muted-foreground" },
} as const;

interface CheckoutStatusPanelProps {
  checkoutId: string;
  /** Opened from PayMongo's return link, so poll for the result */
  returned: boolean;
  /** PayMongo's cancel link; it says nothing about whether a payment went through */
  leftWithoutPaying: boolean;
  onDismiss: () => void;
}

export function CheckoutStatusPanel({ checkoutId, returned, leftWithoutPaying, onDismiss }: Readonly<CheckoutStatusPanelProps>) {
  const [since] = useState(() => Date.now());
  const { data: session, error, isLoading, refetch, isFetching } = useCheckoutSession(checkoutId, { poll: returned, since });
  const refreshAccess = useRefreshAccess();
  const settled = useRef<string | null>(null);

  // Re-read the plan once the server settles the checkout; success unlocks the verified access
  useEffect(() => {
    if (!session || session.status === "pending") return;
    const key = `${session.id}:${session.status}`;
    if (settled.current === key) return;
    settled.current = key;
    refreshAccess();
  }, [session, refreshAccess]);

  if (isLoading) {
    return (
      <section role="status" className="flex items-center gap-3 rounded-2xl border bg-card p-5 text-sm">
        <Loader2 className="size-5 animate-spin motion-reduce:animate-none text-muted-foreground" aria-hidden />
        Checking your checkout…
      </section>
    );
  }

  if (error || !session) {
    return (
      <section className="space-y-3 rounded-2xl border bg-card p-5">
        <FormError message={describeCheckoutError(error)} />
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => refetch()}>Check again</Button>
          <Button variant="ghost" size="sm" onClick={onDismiss}>Back to plans</Button>
        </div>
      </section>
    );
  }

  return (
    <StatusCard
      session={session}
      returned={returned}
      leftWithoutPaying={leftWithoutPaying}
      isChecking={isFetching}
      onCheck={() => refetch()}
      onDismiss={onDismiss}
    />
  );
}

function StatusCard({
  session,
  returned,
  leftWithoutPaying,
  isChecking,
  onCheck,
  onDismiss,
}: Readonly<{
  session: CheckoutSession;
  returned: boolean;
  leftWithoutPaying: boolean;
  isChecking: boolean;
  onCheck: () => void;
  onDismiss: () => void;
}>) {
  const { start, isStarting, cancel, isCancelling } = useCheckoutActions();
  const [actionError, setActionError] = useState<string | null>(null);
  const [processingNote, setProcessingNote] = useState(false);
  const copy = checkoutCopy(session, { returned, leftWithoutPaying });
  const tone = TONES[copy.tone];
  const payable = isPayMongoCheckoutUrl(session.checkout_url);
  const open = session.status === "pending" || (session.status === "failed" && payable);

  const resume = async () => {
    setActionError(null);
    try {
      // The open checkout for this plan is returned for any new request ID, so this finishes its setup
      const resumed = await start({
        plan_code: session.plan.code, expected_plan_version: session.plan.version, request_id: crypto.randomUUID(),
      });
      if (resumed.status === "pending" && isPayMongoCheckoutUrl(resumed.checkout_url)) {
        window.location.assign(resumed.checkout_url);
      }
    } catch (error) {
      setActionError(describeCheckoutError(error));
    }
  };

  const cancelCheckout = async () => {
    setActionError(null);
    try {
      const result = await cancel(session.id);
      // PayMongo keeps a checkout whose payment is processing; say so instead of pretending it closed
      setProcessingNote(result.status === "pending");
    } catch (error) {
      setActionError(describeCheckoutError(error));
    }
  };

  return (
    <section
      className={cn("space-y-3 rounded-2xl border p-5", tone.box)}
      aria-labelledby="checkout-status-title"
      aria-live="polite"
    >
      <div className="flex items-start gap-3">
        <tone.Icon className={cn("mt-0.5 size-5 shrink-0", tone.icon)} aria-hidden />
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="checkout-status-title" className="font-bold">{copy.title}</h2>
            {session.mode === "test" && <TestModeBadge />}
          </div>
          <p className="text-sm">{copy.body}</p>
          {processingNote && (
            <p className="text-sm font-medium">
              A payment for this checkout is still processing, so it can&apos;t be cancelled. Check again in a minute.
            </p>
          )}
          <p className="text-xs text-muted-foreground break-all">Reference {session.id}</p>
        </div>
      </div>

      <FormError message={actionError} />

      <div className="flex flex-wrap gap-2">
        {open && payable && (
          <a href={session.checkout_url ?? undefined} className={buttonVariants({ size: "sm", className: "gap-1.5" })}>
            {session.status === "failed" ? "Try payment again" : "Continue to payment"}
            <ExternalLink className="size-3.5" aria-hidden />
          </a>
        )}
        {session.status === "pending" && !payable && (
          <Button size="sm" onClick={resume} disabled={isStarting}>
            {isStarting ? "Setting up…" : "Continue checkout"}
          </Button>
        )}
        {session.status === "pending" && (
          <Button variant="outline" size="sm" onClick={onCheck} disabled={isChecking}>
            {isChecking ? "Checking…" : "Check status"}
          </Button>
        )}
        {open && (
          <Button variant="outline" size="sm" onClick={cancelCheckout} disabled={isCancelling}>
            {isCancelling ? "Cancelling…" : "Cancel checkout"}
          </Button>
        )}
        {!open && (
          <Button variant={session.status === "succeeded" ? "default" : "outline"} size="sm" onClick={onDismiss}>
            {session.status === "failed" ? "Choose a plan" : "Done"}
          </Button>
        )}
      </div>
    </section>
  );
}
