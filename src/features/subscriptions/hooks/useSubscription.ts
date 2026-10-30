import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { adminSubscriptionService, subscriptionService } from "../services/subscription.service";
import { SUBSCRIPTION_KEYS } from "../constants";
import {
  DemoActivationInput,
  DemoCancelInput,
  PlanCreateInput,
  PlanUpdateInput,
} from "../types";

const HISTORY_PAGE_SIZE = 10;

export const useMySubscription = () => {
  const queryClient = useQueryClient();

  const plansQuery = useQuery({
    queryKey: SUBSCRIPTION_KEYS.PLANS,
    queryFn: () => subscriptionService.getPlans(),
  });

  const stateQuery = useQuery({
    queryKey: SUBSCRIPTION_KEYS.ME,
    queryFn: () => subscriptionService.getMine(),
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: SUBSCRIPTION_KEYS.ME });
    queryClient.invalidateQueries({ queryKey: SUBSCRIPTION_KEYS.HISTORY });
    queryClient.invalidateQueries({ queryKey: SUBSCRIPTION_KEYS.PLANS });
  };

  const activateMutation = useMutation({
    mutationFn: (data: DemoActivationInput) => subscriptionService.activate(data),
    onSuccess: (receipt) => {
      refresh();
      toast.success(`${receipt.event.plan.name} demo plan is active. No money was charged.`);
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (data: DemoCancelInput) => subscriptionService.cancel(data),
    onSuccess: () => {
      refresh();
      toast.success("Demo plan cancelled. You're back on Free.");
    },
  });

  return {
    plans: plansQuery.data ?? [],
    state: stateQuery.data,
    isLoading: plansQuery.isLoading || stateQuery.isLoading,
    error: plansQuery.error ?? stateQuery.error,
    retry: refresh,

    activate: activateMutation.mutateAsync,
    isActivating: activateMutation.isPending,
    activateError: activateMutation.error,
    resetActivate: activateMutation.reset,

    cancel: cancelMutation.mutateAsync,
    isCancelling: cancelMutation.isPending,
    cancelError: cancelMutation.error,
    resetCancel: cancelMutation.reset,
  };
};

export const useSubscriptionHistory = () =>
  useInfiniteQuery({
    queryKey: SUBSCRIPTION_KEYS.HISTORY,
    queryFn: ({ pageParam }) => subscriptionService.getHistory(pageParam, HISTORY_PAGE_SIZE),
    initialPageParam: 0,
    getNextPageParam: (last) =>
      last.offset + last.events.length < last.total ? last.offset + last.events.length : undefined,
  });

export const useAdminPlans = () => {
  const queryClient = useQueryClient();

  const plansQuery = useQuery({
    queryKey: SUBSCRIPTION_KEYS.ADMIN_PLANS,
    queryFn: () => adminSubscriptionService.getPlans(),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: SUBSCRIPTION_KEYS.ADMIN_PLANS });
    queryClient.invalidateQueries({ queryKey: SUBSCRIPTION_KEYS.PLANS });
  };

  const createMutation = useMutation({
    mutationFn: (data: PlanCreateInput) => adminSubscriptionService.createPlan(data),
    onSuccess: (plan) => {
      invalidate();
      toast.success(`${plan.name} saved`);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ code, data }: { code: string; data: PlanUpdateInput }) =>
      adminSubscriptionService.updatePlan(code, data),
    onSuccess: (plan) => {
      invalidate();
      toast.success(`${plan.name} updated`);
    },
  });

  return {
    plans: plansQuery.data ?? [],
    isLoading: plansQuery.isLoading,
    error: plansQuery.error,
    refetch: plansQuery.refetch,

    createPlan: createMutation.mutateAsync,
    updatePlan: updateMutation.mutateAsync,
    isSaving: createMutation.isPending || updateMutation.isPending,
    saveError: createMutation.error ?? updateMutation.error,
    resetSave: () => {
      createMutation.reset();
      updateMutation.reset();
    },
  };
};
