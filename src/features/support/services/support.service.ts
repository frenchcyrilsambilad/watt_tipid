import { apiClient } from "@/shared/api";
import { FeedbackInput, InquiryInput, MyTicket, TicketSummary } from "../types";

export const supportService = {
  async sendFeedback(data: FeedbackInput): Promise<MyTicket> {
    const response = await apiClient.post<MyTicket>("/support/feedback", data);
    return response.data;
  },

  async sendInquiry(data: InquiryInput): Promise<MyTicket> {
    const response = await apiClient.post<MyTicket>("/support/inquiries", data);
    return response.data;
  },

  async getMyTickets(): Promise<TicketSummary[]> {
    const response = await apiClient.get<TicketSummary[]>("/support/tickets");
    return response.data;
  },

  async getMyTicket(id: string): Promise<MyTicket> {
    const response = await apiClient.get<MyTicket>(`/support/tickets/${id}`);
    return response.data;
  },
};
