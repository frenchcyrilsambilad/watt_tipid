"use client";

import { useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SUBSCRIPTION_KEYS } from "../constants";
import { checkoutService } from "../services/subscription.service";
import type { CheckoutInput, CheckoutSession } from "../types";
import { pollDelay } from "../utils/checkout";

/** Re-reads everything that depends on the server-verified plan */
export const useRefreshAccess = () => {
  const queryClient = useQueryClient();
  return useCallback(() => {
    queryClient.invalidateQueries({ queryKey: SUBSCRIPTION_KEYS.ME });
    queryClient.invalidateQueries({ queryKey: SUBSCRIPTION_KEYS.PLANS });
    queryClient.invalidateQueries({ queryKey: SUBSCRIPTION_KEYS.OPEN_CHECKOUT });
  }, [queryClient]);
};

/** The household's open checkout (any tab), only asked for when PayMongo sells the plans */
export const useOpenCheckout = (enabled: boolean) =>
  useQuery({
    queryKey: SUBSCRIPTION_KEYS.OPEN_CHECKOUT,
    queryFn: () => checkoutService.getOpen(),
    enabled,
  });

/** One checkout's status; polls while it's pending after a return from PayMongo */
export const useCheckoutSession = (id: string | null, { poll, since }: { poll: boolean; since: number }) =>
  useQuery({
    queryKey: [...SUBSCRIPTION_KEYS.CHECKOUT, id],
    queryFn: () => checkoutService.get(id as string),
    enabled: id !== null,
    retry: 1,
    refetchInterval: (query) =>
      poll && query.state.data?.status === "pending" ? pollDelay(Date.now() - since) : false,
  });

export const useCheckoutActions = () => {
  const queryClient = useQueryClient();
  const remember = (session: CheckoutSession) => {
    queryClient.setQueryData([...SUBSCRIPTION_KEYS.CHECKOUT, session.id], session);
    queryClient.invalidateQueries({ queryKey: SUBSCRIPTION_KEYS.OPEN_CHECKOUT });
  };

  const start = useMutation({
    mutationFn: (data: CheckoutInput) => checkoutService.start(data),
    onSuccess: remember,
  });

  const cancel = useMutation({
    mutationFn: (id: string) => checkoutService.cancel(id),
    onSuccess: remember,
  });

  return {
    start: start.mutateAsync,
    isStarting: start.isPending,
    startError: start.error,
    resetStart: start.reset,

    cancel: cancel.mutateAsync,
    isCancelling: cancel.isPending,
    cancelError: cancel.error,
  };
};
