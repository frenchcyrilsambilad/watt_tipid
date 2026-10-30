"use client";

import {
  SavingTipsSummaryResponse,
  HouseholdAnalysisStatusResponse,
} from "../types/types";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Sparkles,
  RefreshCw,
  Clock,
  PiggyBank,
  CircleCheck,
} from "lucide-react";
import { useCooldownTimer } from "../hooks/useCooldownTimer";
import {
  formatCurrency,
  SavingsProgress,
  TipCounts,
} from "../utils/saving_tips.utils";
import {
  HEADER_GRADIENT_STYLES,
  MINIMUM_APPLIANCES_FOR_TIPS,
  AI_ASSISTANT_NAME,
} from "../constants/constants";

interface SavingTipsSummaryHeaderProps {
  summary: SavingTipsSummaryResponse | undefined;
  isLoading: boolean;
  analysisStatus: HouseholdAnalysisStatusResponse | undefined;
  onGenerate: () => void;
  isGenerating: boolean;
  progress: SavingsProgress;
  counts: TipCounts;
}

export function SavingTipsSummaryHeader({
  summary,
  isLoading,
  analysisStatus,
  onGenerate,
  isGenerating,
  progress,
  counts,
}: Readonly<SavingTipsSummaryHeaderProps>) {
  const timeRemaining = useCooldownTimer(
    analysisStatus?.next_allowed_analysis_at,
    analysisStatus?.is_cooldown_active,
  );

  if (isLoading) {
    return (
      <div
        className={cn(
          "rounded-3xl p-6 sm:p-8 shadow-md mb-6",
          HEADER_GRADIENT_STYLES,
        )}
      >
        <div className="space-y-3">
          <Skeleton className="h-4 w-40 bg-white/20" />
          <Skeleton className="h-10 w-72 bg-white/30" />
          <Skeleton className="h-4 w-64 bg-white/20" />
          <Skeleton className="h-3 w-full bg-white/20 rounded-full" />
        </div>
      </div>
    );
  }

  const potentialMonthly = summary?.total_potential_monthly_savings ?? 0;
  const potentialYearly = summary?.total_yearly_savings ?? 0;
  const reductionPct = Math.round(
    summary?.percentage_estimated_cost_reduction ?? summary?.percentage_bill_reduction ?? 0,
  );

  const isInProgress = analysisStatus?.session_status === "IN_PROGRESS";
  const isCooldown = Boolean(analysisStatus?.is_cooldown_active);
  const isOutdated = Boolean(analysisStatus?.is_household_outdated);
  const activeCount = analysisStatus?.active_appliance_count ?? 0;
  const canGenerate =
    activeCount >= MINIMUM_APPLIANCES_FOR_TIPS &&
    !isCooldown &&
    !isInProgress &&
    !isGenerating;
  const hasTips = counts.all > 0;
  const hasSavingsEstimate = progress.savedMonthly + progress.remainingMonthly > 0;

  const getGenerateButtonLabel = (): string => {
    if (isInProgress || isGenerating) {
      return "Analyzing your home...";
    }
    if (isOutdated) {
      return "Update my tips";
    }
    return hasTips ? "Get new tips" : "Get my tips";
  };

  const getProgressMessage = (): string => {
    if (!hasSavingsEstimate) {
      return "Progress counts completed tips; these actions have no peso estimate.";
    }
    if (counts.completed === 0) {
      return counts.active === 0 && counts.review > 0
        ? "Check Needs update before following your older tips."
        : "Mark a tip done to track its estimated savings here.";
    }
    if (counts.active === 0) {
      return `Estimated savings from completed tips: ${formatCurrency(progress.savedMonthly)} a month.`;
    }
    return `Completed-tip estimate: ${formatCurrency(progress.savedMonthly)} a month. ${formatCurrency(progress.remainingMonthly)} more to try.`;
  };

  return (
    <section
      data-tour="savings-header"
      aria-labelledby="savings-plan-heading"
      className={`relative overflow-hidden rounded-3xl ${HEADER_GRADIENT_STYLES} p-6 sm:p-8 shadow-lg mb-6`}
    >
      {/* Decorative coins */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-10 -top-10 size-44 rounded-full border-[14px] border-white/5"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute right-20 -bottom-14 size-32 rounded-full border-[10px] border-white/5"
      />

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <h1
            id="savings-plan-heading"
            className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-emerald-200 tracking-wide uppercase"
          >
            <PiggyBank className="size-4" />
            Your savings plan
          </h1>

          {potentialMonthly > 0 ? (
            <>
              <p className="text-2xl sm:text-3xl font-bold leading-tight">
                You could save an estimated{" "}
                <span className="inline-block rounded-xl bg-[#00b067] text-[#012b1c] px-2.5 py-0.5 font-black text-3xl sm:text-4xl tracking-tight">
                  {formatCurrency(potentialMonthly)}
                </span>{" "}
                a month
              </p>
              <p className="text-sm sm:text-base text-emerald-50/90">
                That&apos;s {formatCurrency(potentialYearly)} a year
                {reductionPct > 0 && (
                  <>
                    , or about <strong>{reductionPct}%</strong> off what your
                    appliances are estimated to cost
                  </>
                )}
                .{" "}
                {counts.easyToDo > 0 &&
                  `${counts.easyToDo} of your tips ${counts.easyToDo === 1 ? "is" : "are"} easy, so start there.`}
              </p>
            </>
          ) : (
            <p className="text-2xl sm:text-3xl font-bold leading-tight">
              {hasTips
                ? counts.active > 0
                  ? "Small habits to try for your household"
                  : counts.review > 0
                    ? "Some of your tips need updating"
                    : "You've marked all current tips done"
                : `Let ${AI_ASSISTANT_NAME} find ways to lower your bill`}
            </p>
          )}
        </div>

        <div className="flex flex-col items-start lg:items-end gap-2 shrink-0">
          <Button
            onClick={onGenerate}
            disabled={!canGenerate}
            className="bg-white hover:bg-emerald-50 text-[#1b5e20] font-bold px-5 h-11 rounded-2xl shadow-md gap-2 transition-all duration-200 active:scale-95 disabled:opacity-60 disabled:shadow-none disabled:cursor-not-allowed cursor-pointer"
          >
            {isInProgress || isGenerating ? (
              <RefreshCw className="size-4 animate-spin" />
            ) : (
              <Sparkles className="size-4" />
            )}
            <span>{getGenerateButtonLabel()}</span>
          </Button>

          {(isInProgress || isGenerating) && (
            <StatusChip icon={RefreshCw} spin>
              {AI_ASSISTANT_NAME} is checking your appliances...
            </StatusChip>
          )}
          {isCooldown && !isInProgress && !isGenerating && (
            <StatusChip icon={Clock}>
              New tips available in {timeRemaining || "24h 00m 00s"}
            </StatusChip>
          )}
        </div>
      </div>

      <p className="relative z-10 mt-3 text-xs text-emerald-100/90">
        Savings are estimates from your appliance details, not measured changes to your bill.
      </p>

      {counts.active + counts.completed > 0 && (
        <div className="relative z-10 mt-6 rounded-2xl bg-black/15 border border-white/10 p-4">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm mb-2.5">
            <span className="flex items-center gap-1.5 font-semibold">
              <CircleCheck className="size-4 text-emerald-300" />
              {counts.completed} of {counts.completed + counts.active} tips done
            </span>
            <span className="text-emerald-100/90">{getProgressMessage()}</span>
          </div>
          <div
            role="progressbar"
            aria-label={hasSavingsEstimate ? "Savings progress" : "Tip completion progress"}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress.percentDone}
            className="h-3 w-full rounded-full bg-white/15 overflow-hidden"
          >
            <div
              className="h-full rounded-full bg-[#00e087] transition-[width] duration-700"
              style={{ width: `${progress.percentDone}%` }}
            />
          </div>
        </div>
      )}
    </section>
  );
}

function StatusChip({
  icon: Icon,
  spin,
  children,
}: Readonly<{
  icon: typeof Clock;
  spin?: boolean;
  children: React.ReactNode;
}>) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-xl bg-white/10 text-white border border-white/20">
      <Icon className={cn("size-3.5 text-emerald-200", spin && "animate-spin")} />
      <span>{children}</span>
    </span>
  );
}
