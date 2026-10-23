"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore, AuthSplitLayout, homeFor } from "@/features/authentication";
import { LandingView } from "@/features/landing";
import { LoadingScreen } from "@/shared/ui/LoadingScreen";

export default function RootPage() {
  const { user, isAuthenticated, isLoading, authView, setAuthView } = useAuthStore();
  const router = useRouter();

  // Redirect signed-in users to their dashboard (admins to the admin area)
  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      router.push(homeFor(user?.role));
    }
  }, [isAuthenticated, isLoading, router, user?.role]);

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (authView === "landing") {
    return (
      <LandingView
        onLoginClick={() => setAuthView("login")}
        onRegisterClick={() => setAuthView("register")}
      />
    );
  }

  return (
    <AuthSplitLayout
      view={authView}
      onViewChange={setAuthView}
      onBack={() => setAuthView("landing")}
    />
  );
}
