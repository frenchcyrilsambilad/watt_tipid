"use client";

import { ReceiptText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FormError } from "@/shared/ui/FormError";
import { useSubscriptionHistory } from "../hooks/useSubscription";
import { formatCentavos, formatManilaDate } from "../utils/format";

export function ReceiptHistory() {
  const { data, isLoading, error, fetchNextPage, hasNextPage, isFetchingNextPage, refetch } =
    useSubscriptionHistory();
  const events = data?.pages.flatMap((page) => page.events) ?? [];

  return (
    <section className="space-y-3" aria-labelledby="receipts-heading">
      <div>
        <h2 id="receipts-heading" className="text-xl font-bold">Simulated receipts</h2>
        <p className="text-sm text-muted-foreground">A record of your demo plan changes. No real money was paid.</p>
      </div>

      {isLoading ? (
        <div className="space-y-2" role="status" aria-label="Loading receipts">
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-16 w-full rounded-xl" />
        </div>
      ) : error ? (
        <div className="space-y-2">
          <FormError message="Couldn't load your receipts." />
          <Button variant="outline" size="sm" onClick={() => refetch()}>Try again</Button>
        </div>
      ) : events.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed px-6 py-8 text-center">
          <ReceiptText className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
          <p className="font-semibold">No receipts yet</p>
          <p className="text-sm text-muted-foreground">Receipts appear here when you activate or cancel a demo plan.</p>
        </div>
      ) : (
        <ul className="divide-y rounded-2xl border bg-card">
          {events.map((event) => (
            <li key={event.request_id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
              <div className="min-w-0">
                <p className="font-semibold">
                  {event.kind === "activation" ? "Activated" : "Cancelled"} · {event.plan.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatManilaDate(event.created_at, true)}
                  {event.kind === "activation" && ` · Period ends ${formatManilaDate(event.period_end)}`}
                </p>
              </div>
              <p className="tabular-nums font-semibold">
                {formatCentavos(event.amount_centavos)}{" "}
                <span className="text-xs font-normal text-muted-foreground">simulated</span>
              </p>
            </li>
          ))}
        </ul>
      )}

      {hasNextPage && (
        <Button variant="outline" size="sm" disabled={isFetchingNextPage} onClick={() => fetchNextPage()}>
          {isFetchingNextPage ? "Loading…" : "Show older receipts"}
        </Button>
      )}
    </section>
  );
}
