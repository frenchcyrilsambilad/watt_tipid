"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore, AuthCard } from "@/features/authentication";
import { AdminLoginForm } from "@/features/admin";
import { AppLogo } from "@/shared/ui/AppLogo";
import { LoadingScreen } from "@/shared/ui/LoadingScreen";

export default function AdminLoginPage() {
  const { user, isAuthenticated, isLoading } = useAuthStore();
  const router = useRouter();
  const isAdmin = isAuthenticated && user?.role === "admin";

  useEffect(() => {
    if (!isLoading && isAdmin) {
      router.replace("/admin");
    }
  }, [isLoading, isAdmin, router]);

  if (isLoading || isAdmin) {
    return <LoadingScreen />;
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-6 bg-muted/30 px-4 py-10">
      <div className="flex items-center gap-3">
        <AppLogo size={44} />
        <div className="flex flex-col">
          <span className="font-bold tracking-tight text-lg">WattTipid</span>
          <span className="text-xs leading-none text-muted-foreground font-medium">
            Admin Panel
          </span>
        </div>
      </div>

      <AuthCard
        title="Admin sign in"
        description="Only accounts with admin access can sign in here."
        footer={
          <Link href="/" className="font-semibold text-primary hover:underline">
            Go to the household login
          </Link>
        }
      >
        <AdminLoginForm />
      </AuthCard>
    </main>
  );
}
