import {
  BadgeCheck,
  ChartNoAxesColumn,
  Zap,
  MessageSquare,
  Lightbulb,
  House,
  Settings,
  ShieldCheck,
  LifeBuoy,
  LucideIcon,
  Receipt,
  FileChartColumn,
  Trophy,
} from "lucide-react";

export interface SidebarNavItem {
  title: string;
  url: string;
  icon: LucideIcon;
  disabled?: boolean;
  /** Other pages that belong to this item (shown under its title and highlight) */
  relatedUrls?: string[];
}

export const HOUSEHOLD_MENU_ITEMS: SidebarNavItem[] = [
  { title: "Dashboard", url: "/dashboard", icon: ChartNoAxesColumn },
  { title: "My Household", url: "/household", icon: House },
  { title: "My Bills", url: "/bills", icon: Receipt },
  { title: "Savings Report", url: "/report", icon: FileChartColumn },
  { title: "Appliances", url: "/appliances", icon: Zap },
  { title: "AI Advisor", url: "/chat", icon: MessageSquare },
  {
    title: "Savings Tips",
    url: "/savings-tips",
    icon: Lightbulb,
    relatedUrls: ["/savings-guide"],
  },
  { title: "30-Day Challenge", url: "/challenge", icon: Trophy },
  { title: "Help & Support", url: "/support", icon: LifeBuoy },
  { title: "Plans (demo)", url: "/plans", icon: BadgeCheck },
  { title: "Settings", url: "/settings", icon: Settings },
];

export const ADMIN_PANEL_ITEM: SidebarNavItem = {
  title: "Admin Panel",
  url: "/admin",
  icon: ShieldCheck,
};

const matchesPath = (pathname: string, url: string) =>
  pathname === url || pathname.startsWith(`${url}/`);

/**
 * The menu item for the current page, including its sub-pages
 * (e.g. /support/123 -> Help & Support). The longest URL wins, so
 * /admin/users/123 picks "User Accounts" over the "/admin" overview.
 */
export function findActiveNavItem(
  pathname: string,
  items: SidebarNavItem[],
): SidebarNavItem | undefined {
  const longestMatch = (item: SidebarNavItem) =>
    Math.max(
      ...[item.url, ...(item.relatedUrls ?? [])].map((url) =>
        matchesPath(pathname, url) ? url.length : -1,
      ),
    );
  return items
    .filter((item) => longestMatch(item) >= 0)
    .sort((a, b) => longestMatch(b) - longestMatch(a))[0];
}
