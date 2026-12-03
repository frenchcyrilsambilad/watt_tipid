import { isAxiosError } from "axios";
import type { CheckoutSession, DemoPlan, PaymentMode, SubscriptionState } from "../types";
import { formatCentavos, formatManilaDate } from "./format";

/** The backend's order IDs; anything else in ?checkout= is ignored */
export const CHECKOUT_ID_PATTERN = /^WT-[a-f0-9]{32}$/;

/** Poll quickly right after the return from PayMongo, then slow down, then stop and offer a manual check */
export const CHECKOUT_POLL = { fastMs: 3_000, slowMs: 10_000, fastForMs: 120_000, stopAfterMs: 600_000 } as const;

export const pollDelay = (elapsedMs: number): number | false =>
  elapsedMs >= CHECKOUT_POLL.stopAfterMs ? false
    : elapsedMs >= CHECKOUT_POLL.fastForMs ? CHECKOUT_POLL.slowMs : CHECKOUT_POLL.fastMs;

/** "demo" for older backends that don't send payment_mode */
export const paymentModeOf = (state: Pick<SubscriptionState, "payment_mode"> | undefined): PaymentMode =>
  state?.payment_mode ?? "demo";

export const sellsThroughPayMongo = (mode: PaymentMode): mode is "test" | "live" => mode !== "demo";

/** WattTipid's simulated hosted checkout, used in test mode while PayMongo reviews the merchant account */
export const SIMULATED_CHECKOUT_PATH = "/plans/test-checkout";

/** Only PayMongo's own hosted page, or this site's simulated checkout page, is opened */
export const isPayMongoCheckoutUrl = (
  url: string | null | undefined,
  currentOrigin: string | null = typeof window === "undefined" ? null : window.location.origin,
): url is string => {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "https:" && parsed.hostname === "checkout.paymongo.com") return true;
    return Boolean(currentOrigin)
      && parsed.origin === currentOrigin
      && parsed.pathname === SIMULATED_CHECKOUT_PATH
      && CHECKOUT_ID_PATTERN.test(parsed.searchParams.get("checkout") ?? "");
  } catch {
    return false;
  }
};

export interface PlanAction {
  /** Button text, or null when the plan has no button */
  label: string | null;
  /** Shown instead of the button */
  blockedReason?: string;
}

/** What a plan card offers when plans are sold through PayMongo */
export function paidPlanAction(
  plan: Pick<DemoPlan, "code" | "name" | "monthly_price_centavos">,
  state: Pick<SubscriptionState, "status" | "current_plan" | "period_end">,
  openCheckout: Pick<CheckoutSession, "plan"> | null,
): PlanAction {
  if (plan.monthly_price_centavos === 0) return { label: null };
  if (openCheckout) {
    return openCheckout.plan.code === plan.code
      ? { label: null, blockedReason: "Your checkout for this plan is open above." }
      : { label: null, blockedReason: `Finish or cancel your ${openCheckout.plan.name} checkout first.` };
  }
  const active = state.status === "active";
  if (active && state.current_plan.code === "premium" && plan.code === "standard") {
    return {
      label: null,
      blockedReason: `Standard can be bought after your Premium access ends${state.period_end ? ` on ${formatManilaDate(state.period_end)}` : ""}.`,
    };
  }
  const price = formatCentavos(plan.monthly_price_centavos);
  return active && state.current_plan.code === plan.code
    ? { label: `Add 1 more month · ${price}` }
    : { label: `Buy 1 month · ${price}` };
}

export interface CheckoutCopy {
  title: string;
  body: string;
  tone: "info" | "success" | "error" | "neutral";
}

/** Words for each checkout status. A return from PayMongo alone never means paid. */
export function checkoutCopy(
  session: Pick<CheckoutSession, "status" | "plan" | "amount_centavos" | "period_end" | "checkout_url">,
  context: { returned: boolean; leftWithoutPaying: boolean },
): CheckoutCopy {
  const what = `${session.plan.name} for 1 month (${formatCentavos(session.amount_centavos)})`;
  switch (session.status) {
    case "succeeded":
      return {
        tone: "success",
        title: "Payment confirmed",
        body: `The server confirmed your payment for ${what}. ${session.plan.name} is active${
          session.period_end ? ` until ${formatManilaDate(session.period_end, true)}` : ""}.`,
      };
    case "failed":
      return {
        tone: "error",
        title: "Payment didn't go through",
        body: isPayMongoCheckoutUrl(session.checkout_url)
          ? `No access was added. You can try paying for ${what} again on the same PayMongo page.`
          : `No access was added and this checkout is closed. Choose a plan to start a new checkout.`,
      };
    case "cancelled":
      return {
        tone: "neutral",
        title: "Checkout cancelled",
        body: `The checkout for ${what} was cancelled. No payment was taken.`,
      };
    default:
      if (!isPayMongoCheckoutUrl(session.checkout_url)) {
        return {
          tone: "info",
          title: "Checkout is still being set up",
          body: `Your checkout for ${what} isn't ready yet. Continue to finish setting it up.`,
        };
      }
      if (context.leftWithoutPaying) {
        return {
          tone: "info",
          title: "No payment confirmed yet",
          body: `You came back from PayMongo. The checkout for ${what} is still open, so you can continue to payment or cancel it.`,
        };
      }
      return context.returned
        ? {
          tone: "info",
          title: "Waiting for PayMongo to confirm",
          body: `We're checking the payment for ${what}. This updates by itself, and access starts once PayMongo confirms it.`,
        }
        : {
          tone: "info",
          title: "You have an open checkout",
          body: `Your checkout for ${what} hasn't been paid. Continue to payment or cancel it to choose another plan.`,
        };
  }
}

/** Plain words for checkout request failures */
export function describeCheckoutError(error: unknown): string {
  if (!isAxiosError(error) || !error.response) {
    return "Couldn't reach WattTipid. Check your connection and try again.";
  }
  const { status, data } = error.response;
  const detail = typeof data?.detail === "string" ? data.detail : null;
  if (status === 409 && detail) return detail.endsWith(".") ? detail : `${detail}.`;
  if (status === 429) return "Too many attempts. Wait a minute, then try again.";
  if (status === 503 || status === 502) return "PayMongo checkout is unavailable right now. Try again in a few minutes.";
  if (status === 404) return "That checkout wasn't found. Reload Plans and try again.";
  if (status === 403) return "Only an active household account can buy a plan.";
  return detail ?? "Couldn't start checkout. Try again.";
}

/** A lost response or server error may have created the checkout, so retry with the same request ID */
export const shouldRetainCheckoutRequest = (error: unknown): boolean =>
  !isAxiosError(error) || !error.response || error.response.status >= 500 || error.response.status === 408
  || error.response.status === 429;

export interface SampleInputs {
  currentMonthlyKwh: number;
  replacementMonthlyKwh: number;
  ratePhpPerKwh: number;
  purchasePricePhp: number | null;
}

/** The simple arithmetic behind the Premium sample: savings per 30 days and months to recover the price */
export function sampleSavings(inputs: SampleInputs) {
  const kwhSaved = Math.max(0, inputs.currentMonthlyKwh - inputs.replacementMonthlyKwh);
  const pesoSaved = Math.round(kwhSaved * inputs.ratePhpPerKwh * 100) / 100;
  const paybackMonths = inputs.purchasePricePhp != null && pesoSaved > 0
    ? Math.round((inputs.purchasePricePhp / pesoSaved) * 10) / 10
    : null;
  return { kwhSaved: Math.round(kwhSaved * 10) / 10, pesoSaved, paybackMonths };
}
