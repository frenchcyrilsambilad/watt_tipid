import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "react-toastify";
import { TicketStatus } from "@/features/support/types";
import { STATUS_LABELS } from "@/features/support/constants";
import { adminSupportService } from "../services/adminSupport.service";
import { ADMIN_KEYS } from "../constants/constants";
import { toFormErrorText } from "../utils/errors";
import { SupportFilters } from "../types/support.types";

export const useSupportSummary = () => {
  const summaryQuery = useQuery({
    queryKey: ADMIN_KEYS.SUPPORT_SUMMARY,
    queryFn: () => adminSupportService.getSummary(),
  });
  return {
    summary: summaryQuery.data,
    isLoading: summaryQuery.isLoading,
    error: summaryQuery.error,
  };
};

export const useSupportQueue = (filters: SupportFilters) => {
  const queueQuery = useQuery({
    queryKey: [...ADMIN_KEYS.SUPPORT_TICKETS, filters],
    queryFn: () => adminSupportService.getTickets(filters),
    placeholderData: keepPreviousData,
  });

  return {
    tickets: queueQuery.data?.items ?? [],
    total: queueQuery.data?.total ?? 0,
    isLoading: queueQuery.isLoading,
    isFetching: queueQuery.isFetching,
    error: queueQuery.error,
  };
};

export const useSupportTicket = (id: string) => {
  const queryClient = useQueryClient();
  const queryKey = [...ADMIN_KEYS.SUPPORT_TICKET, id];

  const ticketQuery = useQuery({
    queryKey,
    queryFn: () => adminSupportService.getTicket(id),
    enabled: Boolean(id),
    retry: false,
  });

  const afterChange = () => {
    queryClient.invalidateQueries({ queryKey });
    queryClient.invalidateQueries({ queryKey: ADMIN_KEYS.SUPPORT_TICKETS });
    queryClient.invalidateQueries({ queryKey: ADMIN_KEYS.SUPPORT_SUMMARY });
  };

  const replyMutation = useMutation({
    mutationFn: ({ body, status }: { body: string; status?: TicketStatus }) =>
      adminSupportService.reply(id, body, status),
    onSuccess: () => {
      afterChange();
      toast.success("Reply sent to the household");
    },
  });

  const statusMutation = useMutation({
    mutationFn: (status: TicketStatus) => adminSupportService.setStatus(id, status),
    onSuccess: (ticket) => {
      afterChange();
      toast.success(`Marked ${STATUS_LABELS[ticket.status].admin.toLowerCase()}`);
    },
    onError: (error) => toast.error(toFormErrorText(error) ?? "Couldn't change the status."),
  });

  return {
    ticket: ticketQuery.data,
    isLoading: ticketQuery.isLoading,
    error: ticketQuery.error,

    reply: replyMutation.mutate,
    isReplying: replyMutation.isPending,
    replyError: replyMutation.error,

    setStatus: statusMutation.mutate,
    isChangingStatus: statusMutation.isPending,
  };
};
