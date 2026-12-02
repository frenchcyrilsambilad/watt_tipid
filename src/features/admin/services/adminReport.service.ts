import { apiClient } from "@/shared/api";
import {
  Report,
  ReportOptions,
  ReportRequest,
  SubscriberReport,
  SubscriberReportRequest,
} from "../types/report.types";

const toParams = (request: ReportRequest) => ({
  from_month: request.fromMonth,
  to_month: request.toMonth,
  location: request.location || undefined,
});

/** Reads the file name from a Content-Disposition header */
const fileNameFrom = (header: string | undefined, fallback: string) =>
  header?.match(/filename="([^"]+)"/)?.[1] ?? fallback;

export const adminReportService = {
  async getOptions(): Promise<ReportOptions> {
    const response = await apiClient.get<ReportOptions>("/admin/reports/options");
    return response.data;
  },

  async getReport(request: ReportRequest): Promise<Report> {
    const response = await apiClient.get<Report>(`/admin/reports/${request.type}`, {
      params: toParams(request),
    });
    return response.data;
  },

  /** Confirmed PayMongo payments per subscriber over an inclusive Philippine date range */
  async getSubscriberReport(request: SubscriberReportRequest): Promise<SubscriberReport> {
    const response = await apiClient.get<SubscriberReport>("/admin/reports/subscribers", {
      params: {
        from_date: request.fromDate,
        to_date: request.toDate,
        plan: request.plan || undefined,
        mode: request.mode,
      },
    });
    return response.data;
  },

  /** Downloads the CSV the backend builds from the same report data */
  async downloadCsv(request: ReportRequest): Promise<string> {
    const response = await apiClient.get<Blob>(
      `/admin/reports/${request.type}/export`,
      { params: toParams(request), responseType: "blob" },
    );
    const fileName = fileNameFrom(
      response.headers["content-disposition"] as string | undefined,
      `watttipid-${request.type}.csv`,
    );
    const url = URL.createObjectURL(response.data);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    return fileName;
  },
};
