import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";

export * from "./components/MaintenanceScreen";

export interface SystemStatus {
  maintenance_mode: boolean;
  maintenance_message: string;
  registration_open: boolean;
  ai_features_enabled: boolean;
}

export const SYSTEM_STATUS_KEY = ["systemStatus"] as const;

export const systemService = {
  async getStatus(): Promise<SystemStatus> {
    const response = await apiClient.get<SystemStatus>("/system/status");
    return response.data;
  },
};

/** Admin-controlled switches (maintenance, sign-ups, AI) the household app follows */
export const useSystemStatus = () => {
  const statusQuery = useQuery({
    queryKey: SYSTEM_STATUS_KEY,
    queryFn: () => systemService.getStatus(),
    staleTime: 60_000,
    retry: false,
  });

  return {
    status: statusQuery.data,
    isLoading: statusQuery.isLoading,
  };
};
