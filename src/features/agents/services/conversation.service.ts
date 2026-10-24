import { apiClient } from "@/shared/api";
import {
  ConversationDetail,
  ConversationSummary,
} from "../types/conversation.types";

export const conversationService = {
  async list(limit = 50): Promise<ConversationSummary[]> {
    const response = await apiClient.get<ConversationSummary[]>(
      "/agents/conversations",
      { params: { limit } },
    );
    return response.data;
  },

  async get(id: string): Promise<ConversationDetail> {
    const response = await apiClient.get<ConversationDetail>(
      `/agents/conversations/${id}`,
    );
    return response.data;
  },

  async create(title: string): Promise<ConversationSummary> {
    const response = await apiClient.post<ConversationSummary>(
      "/agents/conversations",
      { title },
    );
    return response.data;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/agents/conversations/${id}`);
  },
};
