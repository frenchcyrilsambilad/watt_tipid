"use client";

import { usePlanAccess } from "@/features/subscriptions/hooks/usePlanAccess";
import { HOUSEHOLD_MENU_ITEMS, SidebarNavItem } from "./navigation";

/** Household navigation; "Plans (demo)" becomes "Plans" once PayMongo checkout sells them */
export function useHouseholdMenuItems(): SidebarNavItem[] {
  const { state } = usePlanAccess();
  const mode = state?.payment_mode;
  if (mode !== "test" && mode !== "live") return HOUSEHOLD_MENU_ITEMS;
  return HOUSEHOLD_MENU_ITEMS.map((item) => (item.url === "/plans" ? { ...item, title: "Plans" } : item));
}
