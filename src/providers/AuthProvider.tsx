"use client";

import { useEffect, ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { useAuthStore, useAuthMe } from "@/features/authentication";
import { authService } from "@/features/authentication/services/auth.service";
import { ACCOUNT_SUSPENDED_EVENT } from "@/shared/api/interceptors";

export default function AuthProvider({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const setUser = useAuthStore((state) => state.setUser);
  const clear = useAuthStore((state) => state.clear);
  const setLoading = useAuthStore((state) => state.setLoading);

  const queryClient = useQueryClient();

  const { data: user, isLoading, isError } = useAuthMe();

  useEffect(() => {
    let isSigningOut = false;
    const handleSuspended = async () => {
      if (isSigningOut) return;
      isSigningOut = true;
      toast.error("Your account has been suspended. Please contact WattTipid support.", {
        toastId: ACCOUNT_SUSPENDED_EVENT,
        autoClose: 8000,
      });
      // Clear the session cookies first so refetches get 401 instead of another 403
      await authService.logout().catch(() => undefined);
      queryClient.clear();
      clear();
      isSigningOut = false;
    };
    window.addEventListener(ACCOUNT_SUSPENDED_EVENT, handleSuspended);
    return () => window.removeEventListener(ACCOUNT_SUSPENDED_EVENT, handleSuspended);
  }, [queryClient, clear]);

  useEffect(() => {
    if (user) {
      setUser(user);
    } else if (isError) {
      clear();
    }
    if (!isLoading) {
      setLoading(false);
    }
  }, [user, isError, isLoading, setUser, clear, setLoading]);

  return <>{children}</>;
}

