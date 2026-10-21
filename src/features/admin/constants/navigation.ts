import {
  ChartColumn,
  FileText,
  House,
  LayoutDashboard,
  Users,
  Zap,
} from "lucide-react";
import { SidebarNavItem } from "@/shared/layout/AppSidebar";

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
    title: "Reports",
    url: "/admin/reports",
    icon: ChartColumn,
  },
  {
    title: "Household App",
    url: "/dashboard",
    icon: House,
  },
];
