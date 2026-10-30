import { Check, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ALL_FEATURES, FEATURE_LABELS, FREE_PLAN_CODE } from "../constants";
import { DemoPlan } from "../types";
import { formatCentavos } from "../utils/format";

interface PlanCardProps {
  plan: DemoPlan;
  isCurrent: boolean;
  /** Why this plan can't be chosen right now, shown instead of the button */
  blockedReason?: string;
  onChoose: (plan: DemoPlan) => void;
}

export function PlanCard({ plan, isCurrent, blockedReason, onChoose }: Readonly<PlanCardProps>) {
  const isFree = plan.code === FREE_PLAN_CODE;
  return (
    <article
      className={cn(
        "flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-xs",
        isCurrent && "border-primary ring-1 ring-primary",
      )}
      aria-label={`${plan.name} plan`}
    >
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-lg font-bold">{plan.name}</h3>
          {isCurrent && (
            <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
              Current plan
            </span>
          )}
        </div>
        <p>
          <span className="text-2xl font-extrabold tabular-nums">{formatCentavos(plan.monthly_price_centavos)}</span>
          <span className="text-sm text-muted-foreground"> / month{isFree ? "" : " · demo price"}</span>
        </p>
        {plan.description && <p className="text-sm text-muted-foreground">{plan.description}</p>}
      </div>

      <ul className="space-y-2 text-sm" aria-label="Included in this plan">
        <li className="flex items-start gap-2">
          <Check className="h-4 w-4 mt-0.5 shrink-0 text-primary" aria-hidden="true" />
          {plan.appliance_limit ? `Up to ${plan.appliance_limit} appliance records` : "No appliance limit"}
        </li>
        {ALL_FEATURES.map((feature) => {
          const included = plan.included_features.includes(feature);
          return (
            <li key={feature} className={cn("flex items-start gap-2", !included && "text-muted-foreground")}>
              {included ? (
                <Check className="h-4 w-4 mt-0.5 shrink-0 text-primary" aria-hidden="true" />
              ) : (
                <Minus className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
              )}
              <span>
                {FEATURE_LABELS[feature]}
                <span className="sr-only">{included ? " (included)" : " (not included)"}</span>
              </span>
            </li>
          );
        })}
      </ul>

      <div className="mt-auto pt-2">
        {isCurrent || isFree ? null : blockedReason ? (
          <p className="text-xs text-muted-foreground">{blockedReason}</p>
        ) : (
          <Button className="w-full rounded-xl" onClick={() => onChoose(plan)}>
            Try {plan.name} (demo)
          </Button>
        )}
      </div>
    </article>
  );
}
