import { apiClient } from "@/shared/api";
import { Challenge, ChallengeStartInput } from "../types";

export const challengeService = {
  async list(limit = 20): Promise<Challenge[]> {
    const response = await apiClient.get<Challenge[]>("/challenges", { params: { limit } });
    return response.data;
  },

  async start(data: ChallengeStartInput): Promise<Challenge> {
    const response = await apiClient.post<Challenge>("/challenges", data);
    return response.data;
  },

  async complete(id: string, followUpBillId: string): Promise<Challenge> {
    const response = await apiClient.post<Challenge>(`/challenges/${id}/complete`, {
      follow_up_bill_id: followUpBillId,
    });
    return response.data;
  },

  async cancel(id: string): Promise<Challenge> {
    const response = await apiClient.post<Challenge>(`/challenges/${id}/cancel`);
    return response.data;
  },
};
