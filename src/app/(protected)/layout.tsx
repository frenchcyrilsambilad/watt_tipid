"use client";

import { useEffect, ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/features/authentication/store/auth.store";
import { LoadingScreen } from "@/shared/ui/LoadingScreen";
import { AppSidebar } from "@/shared/layout/AppSidebar";
import { AppHeader } from "@/shared/layout/AppHeader";
import { TourProviderWrapper } from "@/features/tour";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AnnouncementBanner } from "@/features/content";
import { MaintenanceScreen, useSystemStatus } from "@/features/system";
import { useAuth } from "@/features/authentication";

export default function ProtectedLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const { user, isAuthenticated, isLoading } = useAuthStore();
  const { logout } = useAuth();
  const { status } = useSystemStatus();
  const router = useRouter();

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
        <AppSidebar />
        <SidebarInset className="flex flex-col min-h-screen">
          <AppHeader />
          <AnnouncementBanner />
          <main className="flex-1 p-6 md:p-8 overflow-y-auto">{children}</main>
        </SidebarInset>
      </SidebarProvider>
    </TourProviderWrapper>
  );
}
