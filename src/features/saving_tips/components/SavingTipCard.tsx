"use client";

import { useState } from "react";
import {
  ArrowRight,
  Calculator,
  CircleCheck,
  ExternalLink,
  Flame,
  Lightbulb,
  TriangleAlert,
} from "lucide-react";
import { SavingTipResponse, SavingTipStatus } from "../types/types";
import { CalculationBreakdownDialog } from "./CalculationBreakdownDialog";
import { SavingTipActions } from "./SavingTipActions";
import {
  CATEGORY_ICONS,
  EFFORT_BADGE_STYLES,
  EFFORT_HINTS,
  PRIORITY_CHIP_STYLES,
  PRIORITY_HINTS,
  PRIORITY_LABELS,
} from "../constants/constants";
import {
  calculateTipBreakdown,
  formatCurrency,
  formatDate,
  formatHours,
  formatKwh,
} from "../utils/saving_tips.utils";
import { cn } from "@/lib/utils";
import { formatBillMonth } from "@/features/bills";
import {
  GENERIC_REVIEW_TEXT,
  isOverlapOnly,
  reasonShort,
  reasonText,
} from "../utils/basis.utils";

const LONG_DESCRIPTION_CHARS = 130;

interface SavingTipCardProps {
  tip: SavingTipResponse;
  // Position in the to-do list (1 = biggest saving); omitted outside "To do".
  rank?: number;
  onUpdateStatus: (
    id: string,
    status: Exclude<SavingTipStatus, "stale" | "outdated">,
  ) => void;
  isUpdating: boolean;
}

export function SavingTipCard({
  tip,
  rank,
  onUpdateStatus,
  isUpdating,
}: Readonly<SavingTipCardProps>) {
  const [isBreakdownOpen, setIsBreakdownOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const isCompleted = tip.status === "completed";
  const isOutdated = tip.status === "outdated";
  const isStale = tip.status === "stale";
  const needsReview = isOutdated || isStale;
  const savings = tip.estimated_monthly_savings;
  const hasAmount = tip.tip_type === "CALCULATED" && savings !== null;

  const breakdown = calculateTipBreakdown(tip);
  const showUsageChange =
    hasAmount &&
    !needsReview &&
    breakdown.currentHours > 0 &&
    tip.recommended_daily_usage_reduction_hours !== null;

  const CategoryIcon = CATEGORY_ICONS[tip.appliance_category] ?? Lightbulb;
  const isLongDescription = tip.description.length > LONG_DESCRIPTION_CHARS;
  const suggestedOn = formatDate(tip.generated_at);

  return (
    <>
      <article
        data-tour="savings-tip-card"
        aria-label={tip.title}
        className={cn(
          "group relative flex flex-col sm:flex-row overflow-hidden rounded-2xl border shadow-xs transition-all duration-200",
          isCompleted && "bg-muted/30 border-emerald-500/30",
          needsReview && "bg-card border-amber-500/30",
          !isCompleted &&
            !needsReview &&
            "bg-card border-border hover:border-emerald-600/40 hover:shadow-md",
        )}
      >
        {/* Coupon stub: the saving, readable at a glance */}
        <div
          className={cn(
            "relative flex sm:flex-col items-center justify-between sm:justify-center gap-3 sm:gap-1 px-5 py-4 sm:py-6 sm:w-44 shrink-0 text-left sm:text-center",
            isCompleted && "bg-emerald-600 text-white",
            needsReview && "bg-muted text-muted-foreground",
            !isCompleted &&
              !needsReview &&
              "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
          )}
        >
          {rank !== undefined && (
            <span className="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 hidden sm:flex size-6 items-center justify-center rounded-full bg-emerald-700 text-white text-xs font-bold">
              {rank}
            </span>
          )}

          {hasAmount ? (
            <div className="flex sm:flex-col items-baseline sm:items-center gap-x-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                {isCompleted ? "Est. saving" : "Est. save"}
              </span>
              <span
                className={cn(
                  "text-3xl sm:text-4xl font-black tracking-tight leading-none",
                  needsReview && "line-through decoration-2 opacity-60",
                )}
              >
                {formatCurrency(savings)}
              </span>
              <span className="text-sm font-semibold opacity-90 whitespace-nowrap">
                a month
              </span>
            </div>
          ) : (
            <div className="flex sm:flex-col items-center gap-2 sm:gap-1">
              <Lightbulb className="size-7 sm:size-8" />
              <span className="text-sm font-bold">Smart habit</span>
            </div>
          )}

          {hasAmount && (
            <span className="hidden sm:inline text-xs font-medium opacity-80 mt-1">
              {formatCurrency(savings * 12)} a year
            </span>
          )}

          {rank !== undefined && (
            <span className="sm:hidden flex size-7 items-center justify-center rounded-full bg-emerald-700 text-white text-sm font-bold">
              {rank}
            </span>
          )}
        </div>

        {/* Perforation between stub and body */}
        <div
          aria-hidden
          className="relative border-t-2 sm:border-t-0 sm:border-l-2 border-dashed border-border"
        >
          <span className="absolute -left-3 -top-3 sm:-left-3 sm:-top-3 size-6 rounded-full bg-background border border-border" />
          <span className="absolute -right-3 -top-3 sm:right-auto sm:-left-3 sm:top-auto sm:-bottom-3 size-6 rounded-full bg-background border border-border" />
        </div>

        <div className="flex-1 min-w-0 p-5 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-muted text-foreground">
              <CategoryIcon className="size-3.5" />
              {tip.appliance_name}
            </span>
            <span
              className={cn(
                "text-xs font-semibold px-2.5 py-1 rounded-full border",
                EFFORT_BADGE_STYLES[tip.effort_level],
              )}
            >
              {EFFORT_HINTS[tip.effort_level]}
            </span>
            <span
              title={PRIORITY_HINTS[tip.priority]}
              className={cn(
                "inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full",
                PRIORITY_CHIP_STYLES[tip.priority],
                (isCompleted || needsReview) && "opacity-70",
              )}
            >
              {tip.priority === "HIGH" && <Flame className="size-3.5" />}
              {PRIORITY_LABELS[tip.priority]}
            </span>
            {needsReview && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-200">
                <TriangleAlert className="size-3.5" />
                {isOverlapOnly(tip) ? "Alternative" : "Needs update"}
                {isStale
                  ? ": appliance removed"
                  : !isOverlapOnly(tip) && tip.review_reasons?.[0]
                    ? `: ${reasonShort(tip.review_reasons[0])}`
                    : ""}
              </span>
            )}
            {isCompleted && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                <CircleCheck className="size-3.5" />
                Done
              </span>
            )}
          </div>

          <h3 className="text-lg font-bold leading-snug text-foreground">
            {tip.title}
          </h3>

          {showUsageChange && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="rounded-lg bg-muted px-2.5 py-1">
                <span className="text-muted-foreground">Now </span>
                <strong>{formatHours(breakdown.currentHours)} a day</strong>
              </span>
              <ArrowRight className="size-4 text-emerald-600 shrink-0" />
              <span className="rounded-lg bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 px-2.5 py-1">
                <span className="opacity-80">Try </span>
                <strong>{formatHours(breakdown.newHours)} a day</strong>
              </span>
              <span className="text-muted-foreground">
                = {formatKwh(breakdown.monthlyKwhSaved)} less each month
              </span>
            </div>
          )}

          <div>
            <p
              className={cn(
                "text-sm text-muted-foreground leading-relaxed",
                isLongDescription && !isExpanded && "line-clamp-2",
              )}
            >
              {tip.description}
            </p>
            {isLongDescription && (
              <button
                type="button"
                onClick={() => setIsExpanded((v) => !v)}
                aria-expanded={isExpanded}
                className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline mt-1 cursor-pointer"
              >
                {isExpanded ? "Show less" : "Read more"}
              </button>
            )}
          </div>

          {needsReview && (
            <p className="flex items-start gap-2 text-sm rounded-xl bg-amber-500/10 text-amber-800 dark:text-amber-300 px-3 py-2">
              <TriangleAlert className="size-4 mt-0.5 shrink-0" />
              <span>
                {isStale
                  ? `You deleted your ${tip.appliance_name}, so this tip no longer applies. You can remove it.`
                  : tip.review_reasons && tip.review_reasons.length > 0
                    ? [...new Set(tip.review_reasons.map(reasonText))].join(" ")
                    : `${GENERIC_REVIEW_TEXT} Get new tips to update this one.`}
              </span>
            </p>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-border/70">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
              {hasAmount && (
                <button
                  type="button"
                  onClick={() => setIsBreakdownOpen(true)}
                  className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  <Calculator className="size-3.5" />
                  How we estimated {formatCurrency(savings)}
                </button>
              )}
              {tip.source_url && (
                <a
                  href={tip.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                >
                  <ExternalLink className="size-3.5" />
                  {tip.source_name || "Source"}
                </a>
              )}
              {hasAmount && (
                <span className="text-muted-foreground/80">
                  Estimate at ₱
                  {(tip.basis?.electricity_rate_php_kwh ?? Number(breakdown.impliedRate)).toFixed(2)} per kWh ·{" "}
                  {tip.basis?.projection_days ?? 30}-day month
                  {tip.basis?.bill && ` · ${formatBillMonth(tip.basis.bill.billing_month)} bill`}
                </span>
              )}
              {suggestedOn && (
                <span className="text-muted-foreground/80">
                  Suggested {suggestedOn}
                </span>
              )}
            </div>

            <SavingTipActions
              tipId={tip.id}
              isCompleted={isCompleted}
              needsReview={needsReview}
              isUpdating={isUpdating}
              onUpdateStatus={onUpdateStatus}
            />
          </div>
        </div>
      </article>

      {hasAmount && (
        <CalculationBreakdownDialog
          open={isBreakdownOpen}
          onOpenChange={setIsBreakdownOpen}
          tip={tip}
        />
      )}
    </>
  );
}
