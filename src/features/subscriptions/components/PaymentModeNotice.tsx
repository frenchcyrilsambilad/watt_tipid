"use client";

import { FlaskConical, ShieldCheck } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { SUBSCRIPTION_KEYS } from "../constants";
import type { SubscriptionState } from "../types";

/** True when test checkout runs on WattTipid's PayMongo simulator */
export function usePaymentSimulator(): boolean {
  const client = useQueryClient();
  return Boolean(client.getQueryData<SubscriptionState>(SUBSCRIPTION_KEYS.ME)?.payment_simulator);
}

/** Shown beside every price and checkout action while PayMongo uses test keys */
export function TestModeBadge({ className }: Readonly<{ className?: string }>) {
  const simulated = usePaymentSimulator();
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-xs font-semibold text-amber-900 dark:text-amber-100",
        className,
      )}
    >
      <FlaskConical className="size-3" aria-hidden />
      {simulated ? "Test payment" : "PayMongo test mode"}
    </span>
  );
}

/** How plans are paid for when PayMongo checkout is on */
export function PaymentModeNotice({ mode }: Readonly<{ mode: "test" | "live" }>) {
  const test = mode === "test";
  const simulated = usePaymentSimulator();
  return (
    <aside
      className={cn(
        "flex items-start gap-3 rounded-xl border px-4 py-3 text-sm",
        test
          ? "border-amber-500/30 bg-amber-500/10 text-amber-950 dark:text-amber-50"
          : "border-primary/20 bg-primary/5",
      )}
    >
      {test ? (
        <FlaskConical className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
      ) : (
        <ShieldCheck className="h-5 w-5 shrink-0 mt-0.5 text-primary" aria-hidden="true" />
      )}
      <div className="space-y-0.5">
        <p className="font-semibold">
          {test ? (simulated ? "Test payments (PayMongo checkout simulator)" : "PayMongo test mode") : "Paid securely through PayMongo"}
        </p>
        <p className="opacity-90">
          {test && simulated
            ? "PayMongo is still reviewing WattTipid's merchant account, so checkout runs on a simulator that follows PayMongo's checkout and signed-webhook steps. Use the listed test cards; no real money is charged. Each payment adds one month, and nothing renews by itself."
            : test
            ? "Checkout uses PayMongo test payments, so no real money is charged. Each payment adds one month, and nothing renews by itself."
            : "Each payment adds one month, and nothing renews by itself. Access starts once PayMongo confirms the payment."}
        </p>
      </div>
    </aside>
  );
}
