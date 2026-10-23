"use client";

import { FilterTab } from "../types/types";
import { TipCounts } from "../utils/saving_tips.utils";
import {
  SAVING_TIPS_TABS,
  FILTER_TAB_ACTIVE_STYLES,
} from "../constants/constants";

interface SavingTipsFilterProps {
  activeTab: FilterTab;
  onSelectTab: (tab: FilterTab) => void;
  counts: TipCounts;
}

export function SavingTipsFilter({
  activeTab,
  onSelectTab,
  counts,
}: Readonly<SavingTipsFilterProps>) {
  const tabs = SAVING_TIPS_TABS.filter(
    (tab) => tab.id !== "review" || counts.review > 0 || activeTab === "review",
  );

  return (
    <div
      data-tour="savings-filter-tabs"
      role="tablist"
      aria-label="Filter tips"
      className="flex items-center gap-1 sm:gap-1.5 p-1 rounded-2xl bg-muted/60 w-full sm:w-fit overflow-x-auto mb-5"
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        const count = counts[tab.id];

        return (
          <button
            type="button"
            role="tab"
            aria-selected={isActive}
            key={tab.id}
            onClick={() => onSelectTab(tab.id)}
            className={`flex flex-1 sm:flex-none justify-center items-center gap-1 sm:gap-2 px-2 sm:px-4 py-2 rounded-xl text-[13px] sm:text-sm font-semibold whitespace-nowrap transition-colors shrink-0 cursor-pointer ${
              isActive
                ? FILTER_TAB_ACTIVE_STYLES
                : "text-muted-foreground hover:bg-background hover:text-foreground"
            }`}
          >
            <span className="sm:hidden">{tab.shortLabel ?? tab.label}</span>
            <span className="hidden sm:inline">{tab.label}</span>
            <span
              className={`text-xs min-w-5 px-1.5 py-0.5 rounded-full ${
                isActive
                  ? "bg-white/20 text-white"
                  : tab.id === "review"
                    ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                    : "bg-background text-muted-foreground"
              }`}
            >
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
