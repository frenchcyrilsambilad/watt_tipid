"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/features/authentication/store/auth.store";
import { SUBSCRIPTION_KEYS } from "../constants";
import { subscriptionService } from "../services/subscription.service";
import type { PlanFeature } from "../types";

export function usePlanAccess() {
  const isAdmin = useAuthStore((store) => store.user?.role === "admin");
  const { data: state, isPending, error, refetch } = useQuery({
    queryKey: SUBSCRIPTION_KEYS.ME,
    queryFn: () => subscriptionService.getMine(),
    enabled: !isAdmin,
    refetchInterval: (query) => query.state.data?.status === "active" ? 60_000 : false,
  });

  return {
    state,
    isLoading: !isAdmin && isPending,
    error: isAdmin ? null : error,
    refetch,
    allows: (feature: PlanFeature) =>
      isAdmin || Boolean(state && (!state.access_enforced || state.current_plan.included_features.includes(feature))),
  };
}
