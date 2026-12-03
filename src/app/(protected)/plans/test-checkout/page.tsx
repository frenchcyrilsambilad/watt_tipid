"use client";

import { FormEvent, Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, CreditCard, FlaskConical, Loader2, Lock, Smartphone, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { AppLogo } from "@/shared/ui/AppLogo";
import { FormError } from "@/shared/ui/FormError";
import { getAxiosErrorMessage } from "@/shared/utils/error";
import { SUBSCRIPTION_KEYS } from "@/features/subscriptions/constants";
import { checkoutService } from "@/features/subscriptions/services/subscription.service";
import { formatCentavos } from "@/features/subscriptions/utils/format";
import { CHECKOUT_ID_PATTERN } from "@/features/subscriptions/utils/checkout";

/** The simulator's cards and what each one does, matching the backend list */
const TEST_CARDS = [
  { number: "4343 4343 4343 4345", result: "Payment succeeds", brand: "Visa" },
  { number: "5555 4444 4444 4457", result: "Payment succeeds", brand: "Mastercard" },
  { number: "4400 0000 0000 0016", result: "Card is declined", brand: "Visa" },
  { number: "5100 0000 0000 0198", result: "Insufficient funds", brand: "Mastercard" },
] as const;

type Method = "card" | "gcash" | "paymaya";

/** Payment options shown on the simulated checkout, as PayMongo offers them in the Philippines */
const METHODS: { id: Method; label: string; note: string }[] = [
  { id: "card", label: "Card", note: "Visa or Mastercard" },
  { id: "gcash", label: "GCash", note: "E-wallet" },
  { id: "paymaya", label: "Maya", note: "E-wallet" },
];

const groupCard = (value: string) =>
  value.replace(/\D/g, "").slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ");

const DECLINE_MESSAGES: Record<string, string> = {
  "4400000000000016": "The card was declined. Try another test card.",
  "5100000000000198": "The card has insufficient funds. Try another test card.",
};

export default function TestCheckoutPage() {
  return (
    <Suspense fallback={<Skeleton className="mx-auto h-[32rem] w-full max-w-md rounded-2xl" />}>
      <SimulatedCheckout />
    </Suspense>
  );
}

function SimulatedCheckout() {
  const router = useRouter();
  const params = useSearchParams();
  const raw = params.get("checkout") ?? "";
  const id = CHECKOUT_ID_PATTERN.test(raw) ? raw : null;
  const [method, setMethod] = useState<Method>("card");
  const [card, setCard] = useState("");
  const [expiry, setExpiry] = useState("12/30");
  const [cvc, setCvc] = useState("123");
  const [name, setName] = useState("");
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: session, isLoading, error: loadError } = useQuery({
    queryKey: [...SUBSCRIPTION_KEYS.CHECKOUT, id, "simulator"],
    queryFn: () => checkoutService.get(id as string),
    enabled: Boolean(id),
  });

  const returnUrl = id ? `/plans?checkout=${id}` : "/plans";

  // A closed checkout has nothing to pay; send the household back to its status
  useEffect(() => {
    if (session && session.status !== "pending" && session.status !== "failed") router.replace(returnUrl);
  }, [session, returnUrl, router]);

  const pay = async (event: FormEvent) => {
    event.preventDefault();
    if (!id) return;
    setError(null);
    const digits = card.replace(/\D/g, "");
    if (!TEST_CARDS.some((item) => item.number.replace(/\D/g, "") === digits)) {
      setError("Use one of the test cards listed below. Real cards are never accepted here.");
      return;
    }
    setPaying(true);
    try {
      const result = await checkoutService.simulatePayment(id, { method: "card", card_number: digits });
      if (result.status === "failed") {
        setError(DECLINE_MESSAGES[digits] ?? "The payment failed. Try another test card.");
        setPaying(false);
        return;
      }
      // Like PayMongo's success_url: the plans page confirms the result with the server
      router.replace(returnUrl);
    } catch (err) {
      setError(getAxiosErrorMessage(err) ?? "The test payment could not be processed. Try again.");
      setPaying(false);
    }
  };

  /** E-wallets: PayMongo's test mode asks whether to authorize or fail the payment */
  const payWithWallet = async (wallet: "gcash" | "paymaya", outcome: "paid" | "failed") => {
    if (!id) return;
    setError(null);
    setPaying(true);
    try {
      const result = await checkoutService.simulatePayment(id, { method: wallet, outcome });
      if (result.status === "failed") {
        setError(`The ${wallet === "gcash" ? "GCash" : "Maya"} payment was not authorized. Try again or choose another method.`);
        setPaying(false);
        return;
      }
      router.replace(returnUrl);
    } catch (err) {
      setError(getAxiosErrorMessage(err) ?? "The test payment could not be processed. Try again.");
      setPaying(false);
    }
  };

  const walletName = method === "gcash" ? "GCash" : "Maya";

  if (!id) {
    return (
      <div className="mx-auto max-w-md space-y-4 text-center">
        <p className="text-sm text-muted-foreground">This checkout link is not valid.</p>
        <Link href="/plans" className="text-sm font-semibold text-primary underline">Back to Plans</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-md space-y-4 py-4">
      <div className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-950 dark:text-amber-50">
        <FlaskConical className="mt-0.5 size-4 shrink-0" aria-hidden />
        <p>
          <strong>Test payment.</strong> PayMongo is still reviewing WattTipid&apos;s merchant account, so this page
          simulates PayMongo&apos;s hosted checkout. No real money is charged and real cards are not accepted.
        </p>
      </div>

      <section className="overflow-hidden rounded-2xl border bg-card shadow-lg" aria-labelledby="checkout-title">
        <header className="flex items-center gap-3 border-b bg-muted/40 px-6 py-4">
          <AppLogo size={36} />
          <div className="min-w-0">
            <h1 id="checkout-title" className="text-base font-bold">WattTipid</h1>
            <p className="text-xs text-muted-foreground">Secure checkout · test mode</p>
          </div>
        </header>

        <div className="space-y-5 px-6 py-5">
          {isLoading ? (
            <Skeleton className="h-16 w-full rounded-xl" />
          ) : loadError || !session ? (
            <FormError message={getAxiosErrorMessage(loadError) ?? "This checkout could not be loaded."} />
          ) : (
            <div className="flex items-center justify-between gap-4 rounded-xl bg-muted/50 px-4 py-3">
              <div>
                <p className="text-sm font-semibold">WattTipid {session.plan.name} (1 month)</p>
                <p className="text-xs text-muted-foreground">Qty 1 · does not renew automatically</p>
              </div>
              <p className="text-xl font-extrabold tabular-nums">{formatCentavos(session.amount_centavos)}</p>
            </div>
          )}

          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Pay with</legend>
            <div className="grid grid-cols-3 gap-2">
              {METHODS.map((item) => {
                const selected = method === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={selected}
                    disabled={paying}
                    onClick={() => { setMethod(item.id); setError(null); }}
                    className={cn(
                      "flex flex-col items-center gap-1 rounded-xl border px-2 py-3 text-sm font-semibold transition-colors cursor-pointer",
                      selected ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-muted/60",
                    )}
                  >
                    {item.id === "card"
                      ? <CreditCard className="size-5" aria-hidden />
                      : <Smartphone className="size-5" aria-hidden />}
                    {item.label}
                    <span className="text-[11px] font-normal text-muted-foreground">{item.note}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {method !== "card" ? (
            <div className="space-y-4">
              <div className="rounded-xl border bg-muted/40 px-4 py-4 text-sm">
                <p className="font-semibold">Pay {session ? formatCentavos(session.amount_centavos) : ""} with {walletName}</p>
                <p className="mt-1 text-muted-foreground">
                  In a live payment, {walletName} asks you to log in and approve this amount in the {walletName} app.
                  In test mode no account is used: choose how the test payment ends.
                </p>
              </div>
              {error && <FormError message={error} />}
              <div className="grid gap-2 sm:grid-cols-2">
                <Button
                  type="button"
                  className="gap-2 rounded-xl py-6 font-semibold"
                  disabled={paying || !session}
                  onClick={() => payWithWallet(method, "paid")}
                >
                  {paying ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <CheckCircle2 className="size-4" aria-hidden />}
                  Authorize test payment
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="gap-2 rounded-xl py-6 font-semibold"
                  disabled={paying || !session}
                  onClick={() => payWithWallet(method, "failed")}
                >
                  <XCircle className="size-4" aria-hidden />
                  Fail test payment
                </Button>
              </div>
            </div>
          ) : (
          <>
          <form className="space-y-4" onSubmit={pay} noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="card-number">Card number</Label>
              <div className="relative">
                <CreditCard className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <Input
                  id="card-number"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="4343 4343 4343 4345"
                  className="pl-9 font-mono tracking-wider"
                  value={card}
                  onChange={(e) => setCard(groupCard(e.target.value))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="card-expiry">Expiry (MM/YY)</Label>
                <Input id="card-expiry" autoComplete="off" value={expiry} onChange={(e) => setExpiry(e.target.value.slice(0, 5))} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="card-cvc">CVC</Label>
                <Input id="card-cvc" inputMode="numeric" autoComplete="off" value={cvc} onChange={(e) => setCvc(e.target.value.replace(/\D/g, "").slice(0, 4))} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="card-name">Name on card</Label>
              <Input id="card-name" autoComplete="off" placeholder="Juan Dela Cruz" value={name} onChange={(e) => setName(e.target.value)} />
            </div>

            {error && <FormError message={error} />}

            <Button type="submit" className="w-full gap-2 rounded-xl py-6 text-base font-semibold" disabled={paying || !session}>
              {paying ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Lock className="size-4" aria-hidden />}
              {paying ? "Processing payment…" : session ? `Pay ${formatCentavos(session.amount_centavos)}` : "Pay"}
            </Button>
          </form>

          <div className="rounded-xl border border-dashed px-4 py-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Test cards</p>
            <ul className="space-y-1.5 text-sm">
              {TEST_CARDS.map((item) => (
                <li key={item.number} className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    className="font-mono text-left text-primary underline-offset-2 hover:underline cursor-pointer"
                    onClick={() => { setCard(item.number); setError(null); }}
                  >
                    {item.number}
                  </button>
                  <span className="text-xs text-muted-foreground">{item.brand} · {item.result}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-muted-foreground">Any future expiry date and any 3-digit CVC.</p>
          </div>
          </>
          )}
        </div>

        <footer className="flex items-center justify-between border-t px-6 py-3 text-xs text-muted-foreground">
          <Link href={`${returnUrl}&returned=cancel`} className="font-medium hover:text-foreground">
            ← Cancel and go back
          </Link>
          <span>Payments confirmed by signed webhook</span>
        </footer>
      </section>
    </div>
  );
}
