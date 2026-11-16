import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { userService } from "../services/user.service";
import { UserSettingsPatchRequest } from "../types/types";

export const useUserSettings = () => {
  const queryClient = useQueryClient();

  const settingsQuery = useQuery({
    queryKey: ["userSettings"],
    queryFn: () => userService.getUserSettings(),
  });

  const updateSettingsMutation = useMutation({
    mutationFn: (data: UserSettingsPatchRequest) =>
      userService.updateUserSettings(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["userSettings"] });
      queryClient.invalidateQueries({ queryKey: ["dashboardSummary"] });
      // A new rate makes saved advice need review
      queryClient.invalidateQueries({ queryKey: ["savingTips"] });
      queryClient.invalidateQueries({ queryKey: ["savingTipsSummary"] });
      queryClient.invalidateQueries({ queryKey: ["savingTipsAnalysisStatus"] });
      queryClient.invalidateQueries({ queryKey: ["replacementRecommendations"] });
    },
  });

  return {
    settings: settingsQuery.data,
    isLoading: settingsQuery.isLoading,
    error: settingsQuery.error,
    refetch: settingsQuery.refetch,

    updateSettings: updateSettingsMutation.mutate,
    isUpdating: updateSettingsMutation.isPending,
    updateError: updateSettingsMutation.error,
  };
};
