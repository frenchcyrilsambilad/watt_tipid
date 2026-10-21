import { apiClient } from "@/shared/api";
import { ApplianceResponse, ApplianceUpdate } from "@/features/energy/types/types";
import {
  AdminAppliancePreset,
  AdminElectricityRate,
  AdminHousehold,
  AppliancePresetInput,
  ElectricityRateCreate,
  ElectricityRateUpdate,
  MonthlyEnergyRecord,
  MonthlyEnergyUpdate,
} from "../types/reference.types";

export const adminReferenceService = {
  async getPresets(): Promise<AdminAppliancePreset[]> {
    const response = await apiClient.get<AdminAppliancePreset[]>(
      "/admin/reference/appliance-presets",
    );
    return response.data;
  },

  async createPreset(data: AppliancePresetInput): Promise<AdminAppliancePreset> {
    const response = await apiClient.post<AdminAppliancePreset>(
      "/admin/reference/appliance-presets",
      data,
    );
    return response.data;
  },

  async updatePreset(
    id: string,
    data: Partial<AppliancePresetInput>,
  ): Promise<AdminAppliancePreset> {
    const response = await apiClient.put<AdminAppliancePreset>(
      `/admin/reference/appliance-presets/${id}`,
      data,
    );
    return response.data;
  },

  async deletePreset(id: string): Promise<{ message: string }> {
    const response = await apiClient.delete<{ message: string }>(
      `/admin/reference/appliance-presets/${id}`,
    );
    return response.data;
  },

  async getRates(): Promise<AdminElectricityRate[]> {
    const response = await apiClient.get<AdminElectricityRate[]>(
      "/admin/reference/rates",
    );
    return response.data;
  },

  async createRate(data: ElectricityRateCreate): Promise<AdminElectricityRate> {
    const response = await apiClient.post<AdminElectricityRate>(
      "/admin/reference/rates",
      data,
    );
    return response.data;
  },

  async updateRate(
    id: string,
    data: ElectricityRateUpdate,
  ): Promise<AdminElectricityRate> {
    const response = await apiClient.put<AdminElectricityRate>(
      `/admin/reference/rates/${id}`,
      data,
    );
    return response.data;
  },

  async deleteRate(id: string): Promise<{ message: string }> {
    const response = await apiClient.delete<{ message: string }>(
      `/admin/reference/rates/${id}`,
    );
    return response.data;
  },
};

export const adminHouseholdService = {
  async getHousehold(userId: string): Promise<AdminHousehold> {
    const response = await apiClient.get<AdminHousehold>(
      `/admin/users/${userId}/household`,
    );
    return response.data;
  },

  async updateAppliance(
    userId: string,
    applianceId: string,
    data: ApplianceUpdate,
  ): Promise<ApplianceResponse> {
    const response = await apiClient.put<ApplianceResponse>(
      `/admin/users/${userId}/appliances/${applianceId}`,
      data,
    );
    return response.data;
  },

  async removeAppliance(
    userId: string,
    applianceId: string,
  ): Promise<{ message: string }> {
    const response = await apiClient.delete<{ message: string }>(
      `/admin/users/${userId}/appliances/${applianceId}`,
    );
    return response.data;
  },

  async updateMonth(
    userId: string,
    month: string,
    data: MonthlyEnergyUpdate,
  ): Promise<MonthlyEnergyRecord> {
    const response = await apiClient.put<MonthlyEnergyRecord>(
      `/admin/users/${userId}/monthly-energy/${month}`,
      data,
    );
    return response.data;
  },

  async deleteMonth(userId: string, month: string): Promise<{ message: string }> {
    const response = await apiClient.delete<{ message: string }>(
      `/admin/users/${userId}/monthly-energy/${month}`,
    );
    return response.data;
  },
};
