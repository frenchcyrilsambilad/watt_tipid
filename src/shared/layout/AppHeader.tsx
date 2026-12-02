"use client";

import { usePathname } from "next/navigation";
import { useAuth } from "@/features/authentication";
import { useStartNewChat } from "@/features/agents/hooks/useChatSession";
import { GuideTourButton } from "@/features/tour";
import { SquarePen } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { ADMIN_MENU_ITEMS } from "@/features/admin/constants/navigation";
import { findActiveNavItem } from "./navigation";
import { useHouseholdMenuItems } from "./useHouseholdMenuItems";

export function AppHeader() {
  const { user } = useAuth();
  const pathname = usePathname();
  const startNewChat = useStartNewChat();
  const isChatRoute = pathname === "/chat";
  const isAdminRoute = pathname.startsWith("/admin");
  const householdItems = useHouseholdMenuItems();
  const pageTitle = findActiveNavItem(
    pathname,
    isAdminRoute ? ADMIN_MENU_ITEMS : householdItems,
  )?.title;

  const getInitials = (firstName?: string, lastName?: string) => {
    const f = firstName?.charAt(0) ?? "";
    const l = lastName?.charAt(0) ?? "";
    return (f + l).toUpperCase() || "WT";
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 md:h-20 shrink-0 items-center justify-between gap-3 border-b bg-sidebar px-4 sm:px-6">
      <div className="flex items-center gap-3 sm:gap-4 min-w-0">
        <SidebarTrigger
          className="text-muted-foreground block md:hidden"
          aria-label="Open menu"
        />
        <Separator orientation="vertical" className="block md:hidden" />
        {pageTitle && (
          <span className="md:hidden font-bold text-base truncate">
            {pageTitle}
          </span>
        )}

        {isChatRoute && (
          <Button
            variant="ghost"
            size="sm"
            onClick={startNewChat}
            className="gap-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-accent/80 transition-all text-xs"
            title="Start a new chat conversation"
          >
            <SquarePen className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">New Chat</span>
          </Button>
        )}
      </div>

      <div className="flex items-center gap-3 sm:gap-4 shrink-0">
        {!isAdminRoute && (
          <>
            <GuideTourButton />
            <Separator orientation="vertical" />
          </>
        )}
        <div className="flex items-center gap-3 sm:pl-2">
          <div className="hidden sm:flex flex-col items-end">
            <span className="text-sm font-semibold text-foreground leading-none">
              {user ? `${user.first_name} ${user.last_name}` : "Juan Dela Cruz"}
            </span>
            <span className="text-xxs text-muted-foreground mt-1">
              {user?.email ?? "juandelacruz@email.com"}
            </span>
          </div>

          <div
            className="flex h-9 w-9 md:h-10 md:w-10 items-center justify-center rounded-xl bg-primary text-background font-bold text-sm"
            title={user ? `${user.first_name} ${user.last_name} (${user.email})` : undefined}
          >
            {getInitials(user?.first_name, user?.last_name)}
          </div>
        </div>
      </div>
    </header>
  );
}
