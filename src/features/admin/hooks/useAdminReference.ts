import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { getAxiosErrorMessage } from "@/shared/utils/error";
import { REFERENCE_KEYS } from "@/features/energy/hooks/useReferenceData";
import { ApplianceUpdate } from "@/features/energy/types/types";
import {
  adminHouseholdService,
  adminReferenceService,
} from "../services/adminReference.service";
import { ADMIN_KEYS } from "../constants/constants";
import {
  AppliancePresetInput,
  ElectricityRateCreate,
  ElectricityRateUpdate,
  MonthlyEnergyUpdate,
} from "../types/reference.types";

const toastError = (fallback: string) => (error: unknown) => {
  const message = getAxiosErrorMessage(error);
  toast.error(typeof message === "string" ? message : fallback);
};

export const useAdminPresets = () => {
  const queryClient = useQueryClient();

  const presetsQuery = useQuery({
    queryKey: ADMIN_KEYS.PRESETS,
    queryFn: () => adminReferenceService.getPresets(),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ADMIN_KEYS.PRESETS });
    queryClient.invalidateQueries({ queryKey: REFERENCE_KEYS.APPLIANCE_PRESETS });
  };

  const createMutation = useMutation({
    mutationFn: (data: AppliancePresetInput) =>
      adminReferenceService.createPreset(data),
    onSuccess: (preset) => {
      invalidate();
      toast.success(`${preset.name} added`);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<AppliancePresetInput> }) =>
      adminReferenceService.updatePreset(id, data),
    onSuccess: (preset) => {
      invalidate();
      toast.success(`${preset.name} updated`);
    },
  });

  const visibilityMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      adminReferenceService.updatePreset(id, { is_active: isActive }),
    onSuccess: (preset) => {
      invalidate();
      toast.success(
        preset.is_active
          ? `${preset.name} is available to households`
          : `${preset.name} is hidden from households`,
      );
    },
    onError: toastError("Couldn't change this preset."),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminReferenceService.deletePreset(id),
    onSuccess: () => {
      invalidate();
      toast.success("Preset deleted");
    },
    onError: toastError("Couldn't delete this preset."),
  });

  return {
    presets: presetsQuery.data ?? [],
    isLoading: presetsQuery.isLoading,
    error: presetsQuery.error,

    createPreset: createMutation.mutate,
    isCreating: createMutation.isPending,
    createError: createMutation.error,
    resetCreate: createMutation.reset,

    updatePreset: updateMutation.mutate,
    isUpdating: updateMutation.isPending,
    updateError: updateMutation.error,
    resetUpdate: updateMutation.reset,

    setPresetActive: visibilityMutation.mutate,
    deletePreset: deleteMutation.mutate,
  };
};

export const useAdminRates = () => {
  const queryClient = useQueryClient();

  const ratesQuery = useQuery({
    queryKey: ADMIN_KEYS.RATES,
    queryFn: () => adminReferenceService.getRates(),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ADMIN_KEYS.RATES });
    queryClient.invalidateQueries({ queryKey: REFERENCE_KEYS.CURRENT_RATES });
  };

  const createMutation = useMutation({
    mutationFn: (data: ElectricityRateCreate) => adminReferenceService.createRate(data),
    onSuccess: (rate) => {
      invalidate();
      toast.success(`${rate.provider} rate added`);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: ElectricityRateUpdate }) =>
      adminReferenceService.updateRate(id, data),
    onSuccess: (rate) => {
      invalidate();
      toast.success(`${rate.provider} rate updated`);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminReferenceService.deleteRate(id),
    onSuccess: () => {
      invalidate();
      toast.success("Upcoming rate deleted");
    },
    onError: toastError("Couldn't delete this rate."),
  });

  return {
    rates: ratesQuery.data ?? [],
    isLoading: ratesQuery.isLoading,
    error: ratesQuery.error,

    createRate: createMutation.mutate,
    isCreating: createMutation.isPending,
    createError: createMutation.error,
    resetCreate: createMutation.reset,

    updateRate: updateMutation.mutate,
    isUpdating: updateMutation.isPending,
    updateError: updateMutation.error,
    resetUpdate: updateMutation.reset,

    deleteRate: deleteMutation.mutate,
  };
};

export const useAdminHousehold = (userId: string) => {
  const queryClient = useQueryClient();
  const queryKey = [...ADMIN_KEYS.HOUSEHOLD, userId];

  const householdQuery = useQuery({
    queryKey,
    queryFn: () => adminHouseholdService.getHousehold(userId),
    enabled: Boolean(userId),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey });

  const updateApplianceMutation = useMutation({
    mutationFn: ({ applianceId, data }: { applianceId: string; data: ApplianceUpdate }) =>
      adminHouseholdService.updateAppliance(userId, applianceId, data),
    onSuccess: (appliance) => {
      invalidate();
      toast.success(`${appliance.name} updated`);
    },
  });

  const removeApplianceMutation = useMutation({
    mutationFn: (applianceId: string) =>
      adminHouseholdService.removeAppliance(userId, applianceId),
    onSuccess: () => {
      invalidate();
      toast.success("Appliance removed");
    },
    onError: toastError("Couldn't remove this appliance."),
  });

  const updateMonthMutation = useMutation({
    mutationFn: ({ month, data }: { month: string; data: MonthlyEnergyUpdate }) =>
      adminHouseholdService.updateMonth(userId, month, data),
    onSuccess: () => {
      invalidate();
      toast.success("Bill record corrected");
    },
  });

  const deleteMonthMutation = useMutation({
    mutationFn: (month: string) => adminHouseholdService.deleteMonth(userId, month),
    onSuccess: () => {
      invalidate();
      toast.success("Bill record deleted");
    },
    onError: toastError("Couldn't delete this bill record."),
  });

  return {
    household: householdQuery.data,
    isLoading: householdQuery.isLoading,
    error: householdQuery.error,

    updateAppliance: updateApplianceMutation.mutate,
    isUpdatingAppliance: updateApplianceMutation.isPending,
    updateApplianceError: updateApplianceMutation.error,
    resetUpdateAppliance: updateApplianceMutation.reset,
    removeAppliance: removeApplianceMutation.mutate,

    updateMonth: updateMonthMutation.mutate,
    isUpdatingMonth: updateMonthMutation.isPending,
    updateMonthError: updateMonthMutation.error,
    resetUpdateMonth: updateMonthMutation.reset,
    deleteMonth: deleteMonthMutation.mutate,
  };
};
