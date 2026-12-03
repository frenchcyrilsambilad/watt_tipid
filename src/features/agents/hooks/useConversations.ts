import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { AxiosError } from "axios";
import { conversationService } from "../services/conversation.service";

export const CONVERSATION_KEYS = { list: ["conversations"] } as const;

/** The household's saved chats, newest first */
export const useConversations = () => {
  const queryClient = useQueryClient();

  const listQuery = useQuery({
    queryKey: CONVERSATION_KEYS.list,
    queryFn: () => conversationService.list(),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => conversationService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CONVERSATION_KEYS.list });
      toast.success("Chat deleted");
    },
    onError: (error) => {
      const busy = (error as AxiosError)?.response?.status === 409;
      toast.error(
        busy
          ? "WattBot is still answering in that chat. Try deleting it in a moment."
          : "Couldn't delete the chat. Please try again.",
      );
    },
  });

  return {
    conversations: listQuery.data ?? [],
    isLoading: listQuery.isLoading,
    error: listQuery.error,
    refetch: listQuery.refetch,
    deleteConversation: deleteMutation.mutate,
    isDeleting: deleteMutation.isPending,
  };
};
