"use client";

import Link from "next/link";
import { LockKeyhole } from "lucide-react";
import type { ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorScreen } from "@/shared/ui/ErrorScreen";
import { FEATURE_LABELS } from "../constants";
import { usePlanAccess } from "../hooks/usePlanAccess";
import type { PlanFeature } from "../types";

export function PlanAccessNotice({ title, description }: Readonly<{ title: string; description: string }>) {
  return (
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-primary/20 bg-primary/5 p-5">
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
          <LockKeyhole className="size-4" aria-hidden />
        </span>
        <div className="space-y-1">
          <h2 className="font-semibold">{title}</h2>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      </div>
      <Link href="/plans" className={buttonVariants({ variant: "outline" })}>Compare plans</Link>
    </section>
  );
}

export function PlanGate({
  feature, tier, children,
}: Readonly<{ feature: PlanFeature; tier: "Standard" | "Premium"; children: (enforced: boolean) => ReactNode }>) {
  const access = usePlanAccess();
  if (access.isLoading) return <Skeleton className="h-40 rounded-2xl" role="status" aria-label="Checking plan access" />;
  if (access.error) return <ErrorScreen title="Couldn't check your plan" onRetry={() => access.refetch()} homeHref="/dashboard" />;
  if (!access.allows(feature)) {
    return <PlanAccessNotice title={FEATURE_LABELS[feature]} description={`Available with ${tier === "Standard" ? "Standard or Premium" : "Premium"}.`} />;
  }
  return children(access.state?.access_enforced ?? false);
}
