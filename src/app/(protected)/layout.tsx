"use client";

import { useEffect, ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/features/authentication/store/auth.store";
import { LoadingScreen } from "@/shared/ui/LoadingScreen";
import { AppSidebar } from "@/shared/layout/AppSidebar";
import { AppHeader } from "@/shared/layout/AppHeader";
import { TourProviderWrapper } from "@/features/tour";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AnnouncementBanner } from "@/features/content";
import { MaintenanceScreen, useSystemStatus } from "@/features/system";
import { useAuth } from "@/features/authentication";
import { cn } from "@/lib/utils";

export default function ProtectedLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const { user, isAuthenticated, isLoading } = useAuthStore();
  const { logout } = useAuth();
  const { status } = useSystemStatus();
  const router = useRouter();
  // The chat fills the space left under the header and any announcements
  const isFullHeightPage = usePathname() === "/chat";

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/");
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (!isAuthenticated) {
    return null;
  }

  // Admins keep working during maintenance; households see the admin's message
  if (status?.maintenance_mode && user?.role !== "admin") {
    return (
      <MaintenanceScreen message={status.maintenance_message} onSignOut={() => logout()} />
    );
  }

  return (
    <TourProviderWrapper>
      <SidebarProvider>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
        >
          Skip to main content
        </a>
        <AppSidebar />
        <SidebarInset
          className={cn(
            "flex flex-col min-h-screen min-w-0",
            isFullHeightPage && "h-dvh min-h-0",
          )}
        >
          <AppHeader />
          <AnnouncementBanner />
          <main
            id="main-content"
            tabIndex={-1}
            className={cn(
              "flex-1 p-4 sm:p-6 md:p-8 overflow-y-auto focus:outline-none",
              isFullHeightPage && "flex flex-col min-h-0 overflow-hidden",
            )}
          >
            {children}
          </main>
        </SidebarInset>
      </SidebarProvider>
    </TourProviderWrapper>
  );
}
