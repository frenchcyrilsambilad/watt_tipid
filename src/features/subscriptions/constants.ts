import { PlanFeature, SubscriptionStatus } from "./types";

export const SUBSCRIPTION_KEYS = {
  PLANS: ["subscriptionPlans"],
  ME: ["mySubscription"],
  HISTORY: ["mySubscriptionHistory"],
  ADMIN_PLANS: ["adminSubscriptionPlans"],
} as const;

export const FREE_PLAN_CODE = "free";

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

export const STATUS_LABELS: Record<SubscriptionStatus, string> = {
  free: "Free",
  active: "Active",
  cancelled: "Cancelled",
  expired: "Expired",
};
