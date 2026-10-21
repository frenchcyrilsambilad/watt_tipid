"use client";

import { useEffect, ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/features/authentication/store/auth.store";
import { ADMIN_LOGIN_ROUTE, ADMIN_MENU_ITEMS } from "@/features/admin";
import { LoadingScreen } from "@/shared/ui/LoadingScreen";
import { AppSidebar } from "@/shared/layout/AppSidebar";
import { AppHeader } from "@/shared/layout/AppHeader";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";

export default function AdminLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const { user, isAuthenticated, isLoading } = useAuthStore();
  const router = useRouter();
  const isAdmin = isAuthenticated && user?.role === "admin";

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      router.replace(ADMIN_LOGIN_ROUTE);
    } else if (!isAdmin) {
      // Household accounts never see the admin area; the API also returns 403
      router.replace("/dashboard");
    }
  }, [isLoading, isAuthenticated, isAdmin, router]);

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (!isAdmin) {
    return null;
  }

  return (
    // No TourProviderWrapper: the guided tour covers household pages only
    <SidebarProvider>
      <AppSidebar items={ADMIN_MENU_ITEMS} subtitle="Admin Panel" />
      <SidebarInset className="flex flex-col min-h-screen min-w-0">
        <AppHeader />
        <main className="flex-1 p-6 md:p-8 overflow-y-auto">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
