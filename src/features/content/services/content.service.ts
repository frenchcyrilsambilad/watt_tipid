import { apiClient } from "@/shared/api";
import { ContentType, PublicContentItem } from "../types/types";

export const contentService = {
  async getPublished(type: ContentType): Promise<PublicContentItem[]> {
    const response = await apiClient.get<PublicContentItem[]>(
      `/content/${type}`,
    );
    return response.data;
  },
};
