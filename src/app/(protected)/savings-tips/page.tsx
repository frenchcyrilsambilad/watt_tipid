"use client";

import { useState } from "react";
import Link from "next/link";
import {
  useSavingTips,
  filterTips,
  computeSavingsProgress,
  SavingTipsSummaryHeader,
  SavingTipsFilter,
  SavingTipCard,
  SavingTipsOnboarding,
  SavingTipsEmptyState,
  SavingTipsSkeleton,
  SavingTipsStatusPanel,
  RecommendationBasisPanel,
  getTipsBasis,
  getReviewReasons,
  useCooldownTimer,
  FilterTab,
  SavingTipStatus,
  MINIMUM_APPLIANCES_FOR_TIPS,
} from "@/features/saving_tips";
import { useAppliances } from "@/features/energy/hooks/useAppliances";
import { GeneralTipsSection } from "@/features/content";
import { ErrorScreen } from "@/shared/ui/ErrorScreen";
import { FormError } from "@/shared/ui/FormError";
import { getAxiosErrorMessage } from "@/shared/utils/error";

export default function SavingsTipsPage() {
  const {
    tips,
    tipCounts,
    isLoadingTips,
    tipsError,
    summary,
    isLoadingSummary,
    summaryError,
    analysisStatus,
    analysisStatusError,
    generateTips,
    isGeneratingTips,
    generateError,
    updateStatus,
    isUpdatingStatus,
    updateStatusError,
  } = useSavingTips();

  const { appliances, isLoading: isLoadingAppliances, error: appliancesError } = useAppliances();
  const activeAppliances = appliances.filter((app) => app.is_active);
  const activeCount = activeAppliances.length;
  const isThresholdMet = activeCount >= MINIMUM_APPLIANCES_FOR_TIPS;

  const [activeTab, setActiveTab] = useState<FilterTab>("active");
  const filteredTips = filterTips(tips, activeTab);
  const progress = computeSavingsProgress(
    tips,
    summary?.total_potential_monthly_savings ?? 0,
    summary?.completed_estimated_monthly_savings,
  );
  const isTodoList = activeTab === "active";
  const actionError = generateError || updateStatusError;

  const isInProgress = analysisStatus?.session_status === "IN_PROGRESS";
  const isAnalyzing = isInProgress || isGeneratingTips;
  const isCooldown = Boolean(analysisStatus?.is_cooldown_active);
  const cooldownLeft = useCooldownTimer(
    analysisStatus?.next_allowed_analysis_at,
    analysisStatus?.is_cooldown_active,
  );
  const canGenerate = isThresholdMet && !isCooldown && !isAnalyzing;
  const reviewReasons = getReviewReasons(analysisStatus, tips);
  const needsUpdate = reviewReasons.length > 0;
  const actionMessage = actionError ? getAxiosErrorMessage(actionError) : null;

  const handleUpdateStatus = (
    id: string,
    newStatus: Exclude<SavingTipStatus, "stale" | "outdated">,
  ) => {
    updateStatus({ id, data: { status: newStatus } });
  };

  const handleGenerateTips = async () => {
    try {
      await generateTips();
    } catch (err) {
      console.error("Failed to start household analysis:", err);
    }
  };

  if (isLoadingAppliances || isLoadingTips || isLoadingSummary) {
    return (
      <div className="container max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        <SavingTipsSkeleton />
      </div>
    );
  }

  if (appliancesError || tipsError || summaryError || analysisStatusError) {
    return <ErrorScreen title="Couldn't load your savings tips" homeHref="/dashboard" />;
  }

  if (!isThresholdMet) {
    return (
      <div className="container max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        <SavingTipsOnboarding activeCount={activeCount} />
        <GeneralTipsSection />
      </div>
    );
  }

  return (
    <div className="container max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      <div className="flex justify-end"><Link href="/savings-guide" className="text-sm font-semibold underline">Printable household guide</Link></div>
      <SavingTipsSummaryHeader
        summary={summary}
        isLoading={false}
        analysisStatus={analysisStatus}
        onGenerate={handleGenerateTips}
        isGenerating={isGeneratingTips}
        progress={progress}
        counts={tipCounts}
      />
      <FormError message={typeof actionMessage === "string" ? actionMessage : null} />
      <SavingTipsStatusPanel
        isGenerating={isAnalyzing}
        isFailed={analysisStatus?.session_status === "FAILED"}
        needsUpdate={needsUpdate}
        reviewReasons={reviewReasons}
        applianceCount={activeCount}
        canGenerate={canGenerate}
        cooldownText={isCooldown ? cooldownLeft || "24h 00m 00s" : null}
        onGenerate={handleGenerateTips}
      />
      {tips.length > 0 && (
        <RecommendationBasisPanel view={getTipsBasis(tips)} />
      )}
      <SavingTipsFilter
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        counts={tipCounts}
      />
      {filteredTips.length > 0 ? (
        <div className="flex flex-col gap-4">
          {isTodoList && filteredTips.length > 1 && (
            <p className="text-sm text-muted-foreground -mt-1">
              Sorted by estimated monthly savings. Start with{" "}
              <strong className="text-foreground">#1</strong>.
            </p>
          )}
          {filteredTips.map((tip, index) => (
            <SavingTipCard
              key={tip.id}
              tip={tip}
              rank={isTodoList ? index + 1 : undefined}
              onUpdateStatus={handleUpdateStatus}
              isUpdating={isUpdatingStatus}
            />
          ))}
        </div>
      ) : tips.length === 0 &&
        (isAnalyzing || analysisStatus?.session_status === "FAILED") ? null : (
        <SavingTipsEmptyState
          totalTipsCount={tips.length}
          activeTab={activeTab}
          needsReviewCount={tipCounts.review}
        />
      )}
      <GeneralTipsSection />
    </div>
  );
}
