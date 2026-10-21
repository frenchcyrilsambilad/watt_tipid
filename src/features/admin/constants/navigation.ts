import { FileText, House, LayoutDashboard, Users } from "lucide-react";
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
    title: "Household App",
    url: "/dashboard",
    icon: House,
  },
];
