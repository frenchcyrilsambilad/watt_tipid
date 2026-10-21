import { apiClient } from "@/shared/api";
import { TicketStatus } from "@/features/support/types";
import {
  AdminTicket,
  AdminTicketList,
  SupportFilters,
  SupportSummary,
} from "../types/support.types";

export const SUPPORT_PAGE_SIZE = 20;

export const adminSupportService = {
  async getSummary(): Promise<SupportSummary> {
    const response = await apiClient.get<SupportSummary>("/admin/support/summary");
    return response.data;
  },

  async getTickets(filters: SupportFilters): Promise<AdminTicketList> {
    const response = await apiClient.get<AdminTicketList>("/admin/support/tickets", {
      params: {
        kind: filters.kind || undefined,
        status: filters.status || undefined,
        search: filters.search || undefined,
        page: filters.page,
        page_size: SUPPORT_PAGE_SIZE,
      },
    });
    return response.data;
  },

  async getTicket(id: string): Promise<AdminTicket> {
    const response = await apiClient.get<AdminTicket>(`/admin/support/tickets/${id}`);
    return response.data;
  },

  async reply(id: string, body: string, status?: TicketStatus): Promise<AdminTicket> {
    const response = await apiClient.post<AdminTicket>(`/admin/support/tickets/${id}/replies`, {
      body,
      status,
    });
    return response.data;
  },

  async setStatus(id: string, status: TicketStatus): Promise<AdminTicket> {
    const response = await apiClient.put<AdminTicket>(`/admin/support/tickets/${id}/status`, {
      status,
    });
    return response.data;
  },
};
