import { useQuery } from "@tanstack/react-query";
import { contentService } from "../services/content.service";
import { CONTENT_KEYS } from "../constants/constants";
import { ContentType } from "../types/types";

export const usePublishedContent = (type: ContentType) => {
  const contentQuery = useQuery({
    queryKey: CONTENT_KEYS.PUBLISHED(type),
    queryFn: () => contentService.getPublished(type),
    // Content is optional decoration on these pages; never block them on it
    retry: false,
  });

  return {
    items: contentQuery.data ?? [],
    isLoading: contentQuery.isLoading,
    error: contentQuery.error,
  };
};
