"use client";

import { useState } from "react";
import { BadgeCheck, FlaskConical, Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorScreen } from "@/shared/ui/ErrorScreen";
import { cn } from "@/lib/utils";
import {
  DemoNotice,
  DemoPlan,
  FEATURE_LABELS,
  formatCentavos,
  PlanFields,
  PlanFormDialog,
  useAdminPlans,
} from "@/features/subscriptions";

export default function AdminPlansPage() {
  const { plans, isLoading, error, refetch, createPlan, updatePlan, isSaving, saveError, resetSave } =
    useAdminPlans();
  const [editing, setEditing] = useState<DemoPlan | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const fixedCatalogue = plans.some((plan) => plan.access_enforced);
  // The backend marks plans demo_only: false once they are sold through checkout
  const sold = plans.length > 0 && plans.every((plan) => !plan.demo_only);

  const openDialog = (plan: DemoPlan | null) => {
    resetSave();
    setEditing(plan);
    setDialogOpen(true);
  };

  const save = ({ code, ...fields }: PlanFields & { code: string }, existing: DemoPlan | null) =>
    existing
      ? updatePlan({ code: existing.code, data: { ...fields, expected_version: existing.version } })
      : createPlan({ code, ...fields });

  if (error) return <ErrorScreen title="Couldn't load demo plans" onRetry={() => refetch()} homeHref="/admin" />;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col gap-1 border-b border-border/40 pb-6">
        <h1 className="text-3xl font-extrabold tracking-tight">{sold ? "Plans" : "Demo Plans"}</h1>
        <p className="text-sm text-muted-foreground">
          {sold
            ? "The plans households can buy. Subscribers per plan and income are on the Overview and in Reports → Subscriber payments."
            : "Plans households can compare and try as a demo. Subscriber counts and simulated income are in Reports."}
        </p>
      </div>

      {sold ? (
        <aside className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-950 dark:text-amber-50">
          <FlaskConical className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-0.5">
            <p className="font-semibold">Sold with test payments</p>
            <p className="opacity-90">
              Each plan applies its listed features and appliance limit. Households pay one month at a time with test
              cards; no real money is charged and test payments are never counted as revenue.
            </p>
          </div>
        </aside>
      ) : (
        <DemoNotice enforced={fixedCatalogue} />
      )}

      {!fixedCatalogue && !isLoading && <div className="flex justify-end">
        <Button className="gap-2 rounded-xl" onClick={() => openDialog(null)}>
          <Plus className="h-4 w-4" /> Add demo plan
        </Button>
      </div>}

      {isLoading ? (
        <div className="space-y-2" role="status" aria-label="Loading demo plans">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)}
        </div>
      ) : (
        <ul className="divide-y rounded-2xl border bg-card">
          {plans.map((plan) => {
            const isFree = plan.code === "free";
            return (
              <li key={plan.code} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">{plan.name}</p>
                    <span className="text-xs text-muted-foreground">{plan.code} · v{plan.version}</span>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-xs font-semibold",
                        plan.is_published ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-muted text-muted-foreground",
                      )}
                    >
                      {plan.is_published ? "Published" : "Draft"}
                    </span>
                  </div>
                  <p className="text-sm">
                    <span className="font-semibold tabular-nums">{formatCentavos(plan.monthly_price_centavos)}</span>
                    <span className="text-muted-foreground"> / month · {plan.appliance_limit ? `${plan.appliance_limit} appliance records` : "no appliance limit"}</span>
                  </p>
                  <p className="text-xs text-muted-foreground break-words">
                    {plan.included_features.length > 0
                      ? plan.included_features.map((f) => FEATURE_LABELS[f]).join(" · ")
                      : "No features listed"}
                  </p>
                </div>
                {isFree || fixedCatalogue ? (
                  <p className="text-xs text-muted-foreground sm:text-right sm:max-w-48">{fixedCatalogue ? "Approved capstone plan" : "Built-in Free plan"}</p>
                ) : (
                  <Button variant="outline" size="sm" className="gap-2 self-start sm:self-center" onClick={() => openDialog(plan)}>
                    <Pencil className="h-4 w-4" /> Edit
                  </Button>
                )}
              </li>
            );
          })}
          {plans.length <= 1 && (
            <li className="flex flex-col items-center gap-2 px-6 py-8 text-center">
              <BadgeCheck className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
              <p className="font-semibold">No demo plans yet</p>
              <p className="text-sm text-muted-foreground">Add one to show households a plan comparison.</p>
            </li>
          )}
        </ul>
      )}

      <PlanFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        plan={editing}
        onSubmit={save}
        isSubmitting={isSaving}
        submitError={saveError}
      />
    </div>
  );
}
