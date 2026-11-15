"use client";

import Link from "next/link";
import { LockKeyhole } from "lucide-react";
import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorScreen } from "@/shared/ui/ErrorScreen";
import { FEATURE_LABELS, FEATURE_PITCH, FREE_PLAN_CODE, SUBSCRIPTION_KEYS } from "../constants";
import { usePlanAccess } from "../hooks/usePlanAccess";
import { subscriptionService } from "../services/subscription.service";
import { formatCentavos } from "../utils/format";
import type { DemoPlan, PlanFeature } from "../types";

const priced = (plan: DemoPlan) => `${plan.name} (${formatCentavos(plan.monthly_price_centavos)}/month)`;

/** "Standard (₱99.00/month) and Premium (₱199.00/month)" from the live catalogue */
const joinPlans = (parts: string[]) =>
  parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}` : parts[0];

/**
 * Says which plan unlocks a feature (or gives more appliance room), with its
 * demo price, and what to do next. Prices come from the plan catalogue.
 */
export function PlanAccessNotice({
  title,
  description,
  feature,
  applianceLimit,
}: Readonly<{
  title: string;
  description: string;
  /** The locked feature; names the plans that include it */
  feature?: PlanFeature;
  /** The current appliance limit; names the plans with more room */
  applianceLimit?: number;
}>) {
  const { data: plans = [] } = useQuery({
    queryKey: SUBSCRIPTION_KEYS.PLANS,
    queryFn: () => subscriptionService.getPlans(),
  });
  const paid = plans.filter((plan) => plan.code !== FREE_PLAN_CODE);
  let unlock: string | null = null;
  if (feature) {
    const including = paid.filter((plan) => plan.included_features.includes(feature));
    if (including.length) unlock = `Included in ${joinPlans(including.map(priced))}.`;
  } else if (applianceLimit != null) {
    const roomier = paid.filter((plan) => plan.appliance_limit == null || plan.appliance_limit > applianceLimit);
    if (roomier.length) {
      unlock = `${joinPlans(roomier.map((plan) =>
        `${priced(plan)} allows ${plan.appliance_limit ?? "unlimited"} entries`))}.`;
    }
  }

  return (
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-primary/20 bg-primary/5 p-5">
      <div className="flex min-w-0 flex-1 basis-72 items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
          <LockKeyhole className="size-4" aria-hidden />
        </span>
        <div className="space-y-1">
          <h2 className="font-semibold">{title}</h2>
          <p className="text-sm text-muted-foreground">{description}</p>
          {unlock && (
            <p className="text-sm font-medium">
              {unlock} <span className="font-normal text-muted-foreground">Demo prices; no payment is taken.</span>
            </p>
          )}
        </div>
      </div>
      <Link href="/plans" className={buttonVariants({ className: "rounded-xl" })}>View plans</Link>
    </section>
  );
}

export function PlanGate({
  feature, pageTitle, children,
}: Readonly<{
  feature: PlanFeature;
  /** Shown as the page heading when the whole page is locked */
  pageTitle?: string;
  children: (enforced: boolean) => ReactNode;
}>) {
  const access = usePlanAccess();
  if (access.isLoading) return <Skeleton className="h-40 rounded-2xl" role="status" aria-label="Checking plan access" />;
  if (access.error) return <ErrorScreen title="Couldn't check your plan" onRetry={() => access.refetch()} homeHref="/dashboard" />;
  if (!access.allows(feature)) {
    const notice = <PlanAccessNotice title={FEATURE_LABELS[feature]} description={FEATURE_PITCH[feature]} feature={feature} />;
    return pageTitle ? (
      <div className="space-y-6">
        <h1 className="border-b border-border/40 pb-6 text-3xl font-extrabold tracking-tight">{pageTitle}</h1>
        {notice}
      </div>
    ) : notice;
  }
  return children(access.state?.access_enforced ?? false);
}
