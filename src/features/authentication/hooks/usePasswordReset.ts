import { useMutation } from "@tanstack/react-query";
import { authService } from "../services/auth.service";
import { ResetPasswordInput } from "../schemas/auth.schema";

/** Signed-out password recovery: request a code by email, then set a new password with it */
export const usePasswordReset = () => {
  const requestMutation = useMutation({
    mutationFn: (email: string) => authService.requestPasswordReset(email),
  });

  const confirmMutation = useMutation({
    mutationFn: ({ email, data }: { email: string; data: ResetPasswordInput }) =>
      authService.confirmPasswordReset(email, data),
  });

  return {
    requestCode: requestMutation.mutate,
    isRequestingCode: requestMutation.isPending,
    requestCodeError: requestMutation.error,
    resetRequestCode: requestMutation.reset,

    confirmReset: confirmMutation.mutate,
    isConfirmingReset: confirmMutation.isPending,
  };
};
