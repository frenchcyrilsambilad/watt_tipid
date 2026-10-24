import {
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
}

export const HOUSEHOLD_MENU_ITEMS: SidebarNavItem[] = [
  { title: "Dashboard", url: "/dashboard", icon: ChartNoAxesColumn },
  { title: "My Household", url: "/household", icon: House },
  { title: "My Bills", url: "/bills", icon: Receipt },
  { title: "Savings Report", url: "/report", icon: FileChartColumn },
  { title: "Appliances", url: "/appliances", icon: Zap },
  { title: "AI Advisor", url: "/chat", icon: MessageSquare },
  { title: "Savings Tips", url: "/savings-tips", icon: Lightbulb },
  { title: "30-Day Challenge", url: "/challenge", icon: Trophy },
  { title: "Help & Support", url: "/support", icon: LifeBuoy },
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
  return items
    .filter((item) => matchesPath(pathname, item.url))
    .sort((a, b) => b.url.length - a.url.length)[0];
}
