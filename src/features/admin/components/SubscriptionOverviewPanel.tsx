"use client";

import Link from "next/link";
import { ArrowRight, Crown, FlaskConical, Sparkles, Users, Zap } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useSubscriptionOverview } from "../hooks/useAdminSubscriptions";

const peso = (centavos: number) =>
  `₱${(centavos / 100).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const monthName = (isoDate: string) => {
  const [year, month] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString("en-PH", {
    month: "long", year: "numeric", timeZone: "UTC",
  });
};

const PLAN_ROWS = [
  { code: "free", label: "Free", price: "₱0", icon: Zap, bar: "bg-muted-foreground/40" },
  { code: "standard", label: "Standard", price: "₱99/mo", icon: Sparkles, bar: "bg-sky-500" },
  { code: "premium", label: "Premium", price: "₱199/mo", icon: Crown, bar: "bg-primary" },
] as const;

/** Subscribers per plan and income at a glance on the admin dashboard */
export function SubscriptionOverviewPanel() {
  const { overview, isLoading, error } = useSubscriptionOverview();

  if (isLoading) return <Skeleton className="h-56 rounded-2xl" />;
  if (error || !overview) {
    return (
      <p className="rounded-2xl border border-border bg-card px-5 py-4 text-sm text-muted-foreground">
        Subscription totals are unavailable.
      </p>
    );
  }

  const test = overview.mode === "test";
  const total = Math.max(overview.households, 1);
  const monthAmount = test ? overview.this_month.amount_centavos : overview.this_month.revenue_centavos;
  const allAmount = test ? overview.all_time.amount_centavos : overview.all_time.revenue_centavos;

  return (
    <section className="rounded-2xl border border-border bg-card shadow-xs" aria-labelledby="subscriptions-overview">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-5 py-3">
        <h2 id="subscriptions-overview" className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          <Users className="h-4 w-4" />
          Subscriptions
          {test && (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold normal-case tracking-normal text-amber-900 dark:text-amber-100">
              <FlaskConical className="size-3" aria-hidden />
              Test payments
            </span>
          )}
        </h2>
        <Link
          href="/admin/reports?report=subscribers"
          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline whitespace-nowrap"
        >
          Subscriber report
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid gap-5 px-5 py-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-3">
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black tabular-nums">{overview.paying_subscribers}</span>
            <span className="text-sm text-muted-foreground">
              paying {overview.paying_subscribers === 1 ? "subscriber" : "subscribers"} of {overview.households} households
            </span>
          </div>
          <ul className="space-y-2.5" aria-label="Households by current plan">
            {PLAN_ROWS.map((row) => {
              const count = overview.by_plan[row.code] ?? 0;
              const Icon = row.icon;
              return (
                <li key={row.code} className="space-y-1">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="flex items-center gap-2 font-semibold">
                      <Icon className="h-4 w-4 text-muted-foreground" aria-hidden />
                      {row.label}
                      <span className="text-xs font-normal text-muted-foreground">{row.price}</span>
                    </span>
                    <span className="tabular-nums font-semibold">{count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted" aria-hidden>
                    <div className={cn("h-2 rounded-full", row.bar)} style={{ width: `${Math.round((count / total) * 100)}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
          {overview.expiring_within_7_days > 0 && (
            <p className="text-xs text-amber-700 dark:text-amber-300">
              {overview.expiring_within_7_days} paid {overview.expiring_within_7_days === 1 ? "plan ends" : "plans end"} within 7 days.
            </p>
          )}
        </div>

        <dl className="grid grid-cols-2 gap-3 content-start">
          <div className="rounded-xl bg-muted/50 p-3">
            <dt className="text-xs font-medium text-muted-foreground">{test ? "Test income" : "Income"}, {monthName(overview.month_start)}</dt>
            <dd className="mt-1 text-xl font-extrabold tabular-nums">{peso(monthAmount)}</dd>
            <dd className="text-xs text-muted-foreground">
              {overview.this_month.payments} {overview.this_month.payments === 1 ? "payment" : "payments"}
            </dd>
          </div>
          <div className="rounded-xl bg-muted/50 p-3">
            <dt className="text-xs font-medium text-muted-foreground">{test ? "Test income" : "Income"}, all time</dt>
            <dd className="mt-1 text-xl font-extrabold tabular-nums">{peso(allAmount)}</dd>
            <dd className="text-xs text-muted-foreground">
              {overview.all_time.payments} {overview.all_time.payments === 1 ? "payment" : "payments"}
            </dd>
          </div>
          <p className="col-span-2 text-xs text-muted-foreground">
            {test
              ? "Totals are computed from confirmed test payments. No real money is charged, so live revenue is ₱0.00."
              : "Totals are computed from confirmed PayMongo payments."}
          </p>
        </dl>
      </div>
    </section>
  );
}
