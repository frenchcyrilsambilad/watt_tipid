import { PlanFeature, SubscriptionStatus } from "./types";

export const SUBSCRIPTION_KEYS = {
  PLANS: ["subscriptionPlans"],
  ME: ["mySubscription"],
  HISTORY: ["mySubscriptionHistory"],
  ADMIN_PLANS: ["adminSubscriptionPlans"],
  OPEN_CHECKOUT: ["openCheckout"],
  CHECKOUT: ["checkout"],
} as const;

export const FREE_PLAN_CODE = "free";
export const PREMIUM_PLAN_CODE = "premium";

/** Household-facing names for the backend's feature keys, in display order */
export const FEATURE_LABELS: Record<PlanFeature, string> = {
  estimates: "Appliance cost estimates",
  bill_scanning: "Bill scanning",
  saved_chats: "AI Advisor and saved chats",
  savings_tips: "Personal savings tips",
  savings_reports: "Savings reports",
  printable_guide: "Printable household guide",
  replacement_comparison: "Appliance recommendations and comparisons",
  challenge: "30-Day Challenge",
};

export const ALL_FEATURES = Object.keys(FEATURE_LABELS) as PlanFeature[];

/** One line on what a locked feature does, shown where it's locked */
export const FEATURE_PITCH: Record<PlanFeature, string> = {
  estimates: "See what each appliance costs to run.",
  bill_scanning: "Scan a bill and let WattTipid read it for you.",
  saved_chats: "Ask WattBot about your bills and appliances.",
  savings_tips: "Get tips that fit your household.",
  savings_reports: "Compare two saved bills and see how billing days, daily use and cost changed the total.",
  printable_guide: "Print your current savings tips as a household guide.",
  replacement_comparison: "See lower-energy models for your appliances, with estimated monthly and yearly savings.",
  challenge: "Set a 30-day goal and compare your next bill with your last one.",
};

export const STATUS_LABELS: Record<SubscriptionStatus, string> = {
  free: "Free",
  active: "Active",
  cancelled: "Cancelled",
  expired: "Expired",
};
