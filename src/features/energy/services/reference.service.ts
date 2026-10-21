import { apiClient } from "@/shared/api";
import { AppliancePreset, CurrentRate } from "../types/types";

export const referenceService = {
  async getAppliancePresets(): Promise<AppliancePreset[]> {
    const response = await apiClient.get<AppliancePreset[]>(
      "/reference/appliance-presets",
    );
    return response.data;
  },

  async getCurrentRates(): Promise<CurrentRate[]> {
    const response = await apiClient.get<CurrentRate[]>(
      "/reference/rates/current",
    );
    return response.data;
  },
};
