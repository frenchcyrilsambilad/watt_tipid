import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { challengeService } from "../services/challenge.service";
import { ChallengeStartInput } from "../types";

export const CHALLENGE_KEYS = { list: ["challenges"] } as const;

export const useChallenges = () => {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: CHALLENGE_KEYS.list });

  const listQuery = useQuery({
    queryKey: CHALLENGE_KEYS.list,
    queryFn: () => challengeService.list(),
  });

  const startMutation = useMutation({
    mutationFn: (data: ChallengeStartInput) => challengeService.start(data),
    onSuccess: () => {
      refresh();
      toast.success("Your 30-day challenge has started");
    },
  });

  const completeMutation = useMutation({
    mutationFn: ({ id, billId }: { id: string; billId: string }) =>
      challengeService.complete(id, billId),
    onSuccess: refresh,
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => challengeService.cancel(id),
    onSuccess: () => {
      refresh();
      toast.info("Challenge cancelled");
    },
    onError: () => toast.error("Couldn't cancel the challenge. Reload and try again."),
  });

  const challenges = listQuery.data ?? [];
  return {
    challenges,
    // At most one challenge is open at a time
    openChallenge: challenges.find((c) => c.status === "active") ?? null,
    isLoading: listQuery.isLoading,
    error: listQuery.error,

    startChallenge: startMutation.mutate,
    isStarting: startMutation.isPending,
    startError: startMutation.error,

    completeChallenge: completeMutation.mutate,
    isCompleting: completeMutation.isPending,
    completeError: completeMutation.error,

    cancelChallenge: cancelMutation.mutate,
    isCancelling: cancelMutation.isPending,
  };
};
