import { useQuery } from "@tanstack/react-query";
import { referenceService } from "../services/reference.service";

export const REFERENCE_KEYS = {
  APPLIANCE_PRESETS: ["appliancePresets"],
  CURRENT_RATES: ["currentRates"],
} as const;

/** Common appliances an admin has published for quick entry */
export const useAppliancePresets = () => {
  const presetsQuery = useQuery({
    queryKey: REFERENCE_KEYS.APPLIANCE_PRESETS,
    queryFn: () => referenceService.getAppliancePresets(),
    retry: false,
  });

  return {
    presets: presetsQuery.data ?? [],
    isLoading: presetsQuery.isLoading,
  };
};

/** Each provider's rate in effect today, as published by admins */
export const useCurrentRates = () => {
  const ratesQuery = useQuery({
    queryKey: REFERENCE_KEYS.CURRENT_RATES,
    queryFn: () => referenceService.getCurrentRates(),
    retry: false,
  });

  return {
    rates: ratesQuery.data ?? [],
    isLoading: ratesQuery.isLoading,
    error: ratesQuery.error,
  };
};
