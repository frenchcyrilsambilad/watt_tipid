import { apiClient } from "@/shared/api";
import { ContentType } from "@/features/content/types/types";
import {
  AdminContentCreate,
  AdminContentInput,
  AdminContentItem,
  AdminContentSummary,
} from "../types/content.types";

export const adminContentService = {
  async getSummary(): Promise<AdminContentSummary> {
    const response = await apiClient.get<AdminContentSummary>(
      "/admin/content/summary",
    );
    return response.data;
  },

  async getItems(type: ContentType): Promise<AdminContentItem[]> {
    const response = await apiClient.get<AdminContentItem[]>("/admin/content", {
      params: { type },
    });
    return response.data;
  },

  async createItem(data: AdminContentCreate): Promise<AdminContentItem> {
    const response = await apiClient.post<AdminContentItem>(
      "/admin/content",
      data,
    );
    return response.data;
  },

  async updateItem(
    id: string,
    data: Partial<AdminContentInput>,
  ): Promise<AdminContentItem> {
    const response = await apiClient.put<AdminContentItem>(
      `/admin/content/${id}`,
      data,
    );
    return response.data;
  },

  async deleteItem(id: string): Promise<{ message: string }> {
    const response = await apiClient.delete<{ message: string }>(
      `/admin/content/${id}`,
    );
    return response.data;
  },
};
