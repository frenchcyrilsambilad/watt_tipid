import {
  LucideIcon,
  Snowflake,
  CookingPot,
  Tv,
  WashingMachine,
  Lightbulb,
  Smartphone,
  Plug,
} from "lucide-react";
import { SavingTipPriority, SavingTipEffort, FilterTab } from "../types/types";

export const MINIMUM_APPLIANCES_FOR_TIPS = 5;
export const DEFAULT_ELECTRICITY_RATE = "14.89"; // VECO published rate, effective Oct 23, 2026
export const DEFAULT_REDUCTION_HOURS = 1.0;
export const AI_ASSISTANT_NAME = "WattBot";

// "review" groups tips whose appliance was changed (outdated) or deleted (stale).
// It is hidden when empty.
export const SAVING_TIPS_TABS: {
  id: FilterTab;
  label: string;
  shortLabel?: string;
}[] = [
  { id: "active", label: "To do" },
  { id: "completed", label: "Done" },
  { id: "review", label: "Needs update", shortLabel: "Update" },
  { id: "all", label: "All" },
];

export const PRIORITY_LABELS: Record<SavingTipPriority, string> = {
  HIGH: "High priority",
  MEDIUM: "Medium priority",
  LOW: "Low priority",
};

// Plain-language meaning, shown as the chip's tooltip
export const PRIORITY_HINTS: Record<SavingTipPriority, string> = {
  HIGH: "Do this first: it makes the biggest difference",
  MEDIUM: "Worth doing after the high-priority tips",
  LOW: "Nice to have: a smaller saving",
};

export const PRIORITY_CHIP_STYLES: Record<SavingTipPriority, string> = {
  HIGH: "bg-rose-500/10 text-rose-700 dark:text-rose-300",
  MEDIUM: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  LOW: "bg-slate-500/10 text-slate-700 dark:text-slate-300",
};

export const EFFORT_LABELS: Record<SavingTipEffort, string> = {
  LOW: "Easy",
  MEDIUM: "Moderate",
  HIGH: "Hard",
};

export const EFFORT_HINTS: Record<SavingTipEffort, string> = {
  LOW: "Easy effort: a small habit change",
  MEDIUM: "Moderate effort",
  HIGH: "Hard: takes real effort",
};

export const EFFORT_BADGE_STYLES: Record<SavingTipEffort, string> = {
  LOW: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
  MEDIUM:
    "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25",
  HIGH: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25",
};

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Cooling: Snowflake,
  Kitchen: CookingPot,
  Entertainment: Tv,
  Laundry: WashingMachine,
  Lighting: Lightbulb,
  Devices: Smartphone,
  Other: Plug,
};

export const HEADER_GRADIENT_STYLES =
  "bg-linear-to-br from-[#1b5e20] via-[#1e6624] to-[#154d1a] text-white";

export const FILTER_TAB_ACTIVE_STYLES =
  "bg-linear-to-br from-[#1b5e20] via-[#1e6624] to-[#154d1a] text-primary-foreground shadow-xs";
