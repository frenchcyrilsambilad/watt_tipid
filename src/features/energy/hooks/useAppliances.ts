import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { getAxiosErrorMessage } from "@/shared/utils/error";
import { applianceService } from "../services/appliance.service";
import { ApplianceCreate, ApplianceUpdate } from "../types/types";

const failed = (action: string) => (error: unknown) => {
  const detail = getAxiosErrorMessage(error);
  toast.error(
    typeof detail === "string" && detail
      ? `Couldn't ${action}: ${detail}`
      : `Couldn't ${action}. Check your connection and try again.`,
  );
};

export const useAppliances = () => {
  const queryClient = useQueryClient();

  const appliancesQuery = useQuery({
    queryKey: ["appliances"],
    queryFn: () => applianceService.getAppliances(),
  });

  const createMutation = useMutation({
    mutationFn: (data: ApplianceCreate) =>
      applianceService.createAppliance(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["appliances"] });
      queryClient.invalidateQueries({ queryKey: ["dashboardSummary"] });
      queryClient.invalidateQueries({ queryKey: ["savingTips"] });
      queryClient.invalidateQueries({ queryKey: ["savingTipsSummary"] });
      // Appliance changes can make saved advice need review
      queryClient.invalidateQueries({ queryKey: ["savingTipsAnalysisStatus"] });
      toast.success("Appliance added");
    },
    onError: failed("add the appliance"),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: ApplianceUpdate }) =>
      applianceService.updateAppliance(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["appliances"] });
      queryClient.invalidateQueries({ queryKey: ["dashboardSummary"] });
      queryClient.invalidateQueries({ queryKey: ["savingTips"] });
      queryClient.invalidateQueries({ queryKey: ["savingTipsSummary"] });
      // Appliance changes can make saved advice need review
      queryClient.invalidateQueries({ queryKey: ["savingTipsAnalysisStatus"] });
      toast.success("Changes saved");
    },
    onError: failed("save your changes"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => applianceService.deleteAppliance(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["appliances"] });
      queryClient.invalidateQueries({ queryKey: ["dashboardSummary"] });
      queryClient.invalidateQueries({ queryKey: ["savingTips"] });
      queryClient.invalidateQueries({ queryKey: ["savingTipsSummary"] });
      // Appliance changes can make saved advice need review
      queryClient.invalidateQueries({ queryKey: ["savingTipsAnalysisStatus"] });
      toast.success("Appliance deleted");
    },
    onError: failed("delete the appliance"),
  });

  return {
    appliances: appliancesQuery.data ?? [],
    isLoading: appliancesQuery.isLoading,
    error: appliancesQuery.error,

    createAppliance: createMutation.mutate,
    isCreating: createMutation.isPending,
    createError: createMutation.error,

    updateAppliance: updateMutation.mutate,
    isUpdating: updateMutation.isPending,
    updateError: updateMutation.error,

    deleteAppliance: deleteMutation.mutate,
    isDeleting: deleteMutation.isPending,
    deleteError: deleteMutation.error,
  };
};
