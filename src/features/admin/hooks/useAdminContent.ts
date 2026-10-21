import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { getAxiosErrorMessage } from "@/shared/utils/error";
import { CONTENT_KEYS } from "@/features/content/constants/constants";
import { ContentType } from "@/features/content/types/types";
import { adminContentService } from "../services/adminContent.service";
import { ADMIN_KEYS, CONTENT_TYPE_LABELS } from "../constants/constants";
import { AdminContentCreate, AdminContentInput } from "../types/content.types";

export const useAdminContentSummary = () => {
  const summaryQuery = useQuery({
    queryKey: ADMIN_KEYS.CONTENT_SUMMARY,
    queryFn: () => adminContentService.getSummary(),
  });

  return {
    summary: summaryQuery.data,
    isLoading: summaryQuery.isLoading,
    error: summaryQuery.error,
  };
};

export const useAdminContent = (type: ContentType) => {
  const queryClient = useQueryClient();
  const label = CONTENT_TYPE_LABELS[type].singular;

  const itemsQuery = useQuery({
    queryKey: [...ADMIN_KEYS.CONTENT, type],
    queryFn: () => adminContentService.getItems(type),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ADMIN_KEYS.CONTENT });
    queryClient.invalidateQueries({ queryKey: ADMIN_KEYS.CONTENT_SUMMARY });
    // Household views of this content refresh right away
    queryClient.invalidateQueries({ queryKey: CONTENT_KEYS.PUBLISHED(type) });
  };

  const showError = (fallback: string) => (error: unknown) => {
    const message = getAxiosErrorMessage(error);
    toast.error(typeof message === "string" ? message : fallback);
  };

  const createMutation = useMutation({
    mutationFn: (data: AdminContentCreate) =>
      adminContentService.createItem(data),
    onSuccess: (item) => {
      invalidate();
      toast.success(
        item.is_published ? `${label} published` : `${label} saved as a draft`,
      );
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<AdminContentInput> }) =>
      adminContentService.updateItem(id, data),
    onSuccess: () => {
      invalidate();
      toast.success(`${label} updated`);
    },
  });

  const publishMutation = useMutation({
    mutationFn: ({ id, isPublished }: { id: string; isPublished: boolean }) =>
      adminContentService.updateItem(id, { is_published: isPublished }),
    onSuccess: (item) => {
      invalidate();
      toast.success(
        item.is_published
          ? `${label} published`
          : `${label} hidden from households`,
      );
    },
    onError: showError(`Couldn't change whether this ${label.toLowerCase()} is published.`),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminContentService.deleteItem(id),
    onSuccess: () => {
      invalidate();
      toast.success(`${label} deleted`);
    },
    onError: showError(`Couldn't delete this ${label.toLowerCase()}.`),
  });

  return {
    items: itemsQuery.data ?? [],
    isLoading: itemsQuery.isLoading,
    error: itemsQuery.error,

    createItem: createMutation.mutate,
    isCreating: createMutation.isPending,
    createError: createMutation.error,
    resetCreate: createMutation.reset,

    updateItem: updateMutation.mutate,
    isUpdating: updateMutation.isPending,
    updateError: updateMutation.error,
    resetUpdate: updateMutation.reset,

    setPublished: publishMutation.mutate,
    deleteItem: deleteMutation.mutate,
  };
};
