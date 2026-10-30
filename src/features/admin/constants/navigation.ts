import {
  BadgeCheck,
  ChartColumn,
  FileText,
  House,
  LayoutDashboard,
  LifeBuoy,
  Settings,
  Users,
  Zap,
} from "lucide-react";
import { SidebarNavItem } from "@/shared/layout/navigation";

export const ADMIN_MENU_ITEMS: SidebarNavItem[] = [
  {
    title: "Overview",
    url: "/admin",
    icon: LayoutDashboard,
  },
  {
    title: "User Accounts",
    url: "/admin/users",
    icon: Users,
  },
  {
    title: "Content",
    url: "/admin/content",
    icon: FileText,
  },
  {
    title: "Appliances & Rates",
    url: "/admin/reference",
    icon: Zap,
  },
  {
    title: "Demo Plans",
    url: "/admin/plans",
    icon: BadgeCheck,
  },
  {
    title: "Reports",
    url: "/admin/reports",
    icon: ChartColumn,
  },
  {
    title: "Help & Support",
    url: "/admin/support",
    icon: LifeBuoy,
  },
  {
    title: "System",
    url: "/admin/system",
    icon: Settings,
  },
  {
    title: "Household App",
    url: "/dashboard",
    icon: House,
  },
];
