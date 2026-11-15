import { apiClient } from "@/shared/api";
import { Bill, BillExtraction, BillInput } from "../types";

export const billService = {
  /** Sends the bill to the AI reader. Nothing is saved until the household reviews it. */
  async extract(file: File): Promise<BillExtraction> {
    const form = new FormData();
    form.append("file", file);
    const response = await apiClient.post<BillExtraction>("/bills/extract", form, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 120_000,
    });
    return response.data;
  },

  async getBills(forReport = false): Promise<Bill[]> {
    const response = await apiClient.get<Bill[]>(forReport ? "/bills/report-input" : "/bills");
    return response.data;
  },

  async saveBill(data: BillInput): Promise<Bill> {
    const response = await apiClient.post<Bill>("/bills", data);
    return response.data;
  },

  async deleteBill(id: string): Promise<{ message: string }> {
    const response = await apiClient.delete<{ message: string }>(`/bills/${id}`);
    return response.data;
  },
};
