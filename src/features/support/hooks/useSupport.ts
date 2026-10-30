import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { supportService } from "../services/support.service";
import { SUPPORT_KEYS } from "../constants";
import { FeedbackInput, InquiryInput } from "../types";

export const useMyTickets = () => {
  const queryClient = useQueryClient();

  const ticketsQuery = useQuery({
    queryKey: SUPPORT_KEYS.MY_TICKETS,
    queryFn: () => supportService.getMyTickets(),
    refetchInterval: 30000,
    refetchOnWindowFocus: true,
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: SUPPORT_KEYS.MY_TICKETS });

  const feedbackMutation = useMutation({
    mutationFn: (data: FeedbackInput) => supportService.sendFeedback(data),
    onSuccess: () => {
      refresh();
      toast.success("Thanks! Your feedback was sent to the WattTipid team.");
    },
  });

  const inquiryMutation = useMutation({
    mutationFn: (data: InquiryInput) => supportService.sendInquiry(data),
    onSuccess: () => {
      refresh();
      toast.success("Sent. You'll see the team's reply here.");
    },
  });

  return {
    tickets: ticketsQuery.data ?? [],
    isLoading: ticketsQuery.isLoading,
    error: ticketsQuery.error,

    sendFeedback: feedbackMutation.mutate,
    isSendingFeedback: feedbackMutation.isPending,
    feedbackError: feedbackMutation.error,
    resetFeedback: feedbackMutation.reset,

    sendInquiry: inquiryMutation.mutate,
    isSendingInquiry: inquiryMutation.isPending,
    inquiryError: inquiryMutation.error,
    resetInquiry: inquiryMutation.reset,
  };
};

export const useMyTicket = (id: string) => {
  const queryClient = useQueryClient();

  const ticketQuery = useQuery({
    queryKey: SUPPORT_KEYS.MY_TICKET(id),
    queryFn: async () => {
      const ticket = await supportService.getMyTicket(id);
      // Opening a ticket marks its reply as read, so the list badge clears too
      queryClient.invalidateQueries({ queryKey: SUPPORT_KEYS.MY_TICKETS });
      return ticket;
    },
    enabled: Boolean(id),
    refetchInterval: 30000,
    refetchOnWindowFocus: true,
    retry: false,
  });

  return {
    ticket: ticketQuery.data,
    isLoading: ticketQuery.isLoading,
    error: ticketQuery.error,
  };
};
