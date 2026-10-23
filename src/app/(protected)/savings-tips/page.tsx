"use client";

import { useState } from "react";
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
  FilterTab,
  SavingTipStatus,
  MINIMUM_APPLIANCES_FOR_TIPS,
} from "@/features/saving_tips";
import { useAppliances } from "@/features/energy/hooks/useAppliances";
import { GeneralTipsSection } from "@/features/content";

export default function SavingsTipsPage() {
  const {
    tips,
    tipCounts,
    isLoadingTips,
    summary,
    isLoadingSummary,
    analysisStatus,
    generateTips,
    isGeneratingTips,
    updateStatus,
    isUpdatingStatus,
  } = useSavingTips();

  const { appliances, isLoading: isLoadingAppliances } = useAppliances();
  const activeAppliances = appliances.filter((app) => app.is_active);
  const activeCount = activeAppliances.length;
  const isThresholdMet = activeCount >= MINIMUM_APPLIANCES_FOR_TIPS;

  const [activeTab, setActiveTab] = useState<FilterTab>("active");
  const filteredTips = filterTips(tips, activeTab);
  const progress = computeSavingsProgress(
    tips,
    summary?.total_potential_monthly_savings ?? 0,
  );
  const isTodoList = activeTab === "active";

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
      <SavingTipsSummaryHeader
        summary={summary}
        isLoading={false}
        analysisStatus={analysisStatus}
        onGenerate={handleGenerateTips}
        isGenerating={isGeneratingTips}
        progress={progress}
        counts={tipCounts}
      />
      <SavingTipsFilter
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        counts={tipCounts}
      />
      {filteredTips.length > 0 ? (
        <div className="flex flex-col gap-4">
          {isTodoList && filteredTips.length > 1 && (
            <p className="text-sm text-muted-foreground -mt-1">
              Sorted by how much you save. Start with{" "}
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
      ) : (
        <SavingTipsEmptyState
          totalTipsCount={tips.length}
          activeTab={activeTab}
        />
      )}
      <GeneralTipsSection />
    </div>
  );
}
