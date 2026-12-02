import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { getAxiosErrorMessage } from "@/shared/utils/error";
import { adminReportService } from "../services/adminReport.service";
import { ADMIN_KEYS } from "../constants/constants";
import { ReportRequest, SubscriberReportRequest } from "../types/report.types";

export const useReportOptions = () => {
  const optionsQuery = useQuery({
    queryKey: ADMIN_KEYS.REPORT_OPTIONS,
    queryFn: () => adminReportService.getOptions(),
  });

  return {
    options: optionsQuery.data,
    isLoading: optionsQuery.isLoading,
    error: optionsQuery.error,
    refetch: optionsQuery.refetch,
  };
};

/** The report for the last submitted filters (null until one is generated) */
export const useReport = (request: ReportRequest | null) => {
  const reportQuery = useQuery({
    queryKey: [...ADMIN_KEYS.REPORT, request],
    queryFn: () => adminReportService.getReport(request as ReportRequest),
    enabled: request !== null,
    retry: false,
  });

  const exportMutation = useMutation({
    mutationFn: (req: ReportRequest) => adminReportService.downloadCsv(req),
    onSuccess: (fileName) => toast.success(`Downloaded ${fileName}`),
    onError: (error) => {
      const message = getAxiosErrorMessage(error);
      toast.error(typeof message === "string" ? message : "Couldn't export the report.");
    },
  });

  return {
    report: reportQuery.data,
    isLoading: reportQuery.isFetching,
    error: reportQuery.error,
    refetch: reportQuery.refetch,

    exportCsv: exportMutation.mutate,
    isExporting: exportMutation.isPending,
  };
};

/** The subscriber payments report for the last submitted filters (null until one is generated) */
export const useSubscriberReport = (request: SubscriberReportRequest | null) => {
  const reportQuery = useQuery({
    queryKey: [...ADMIN_KEYS.SUBSCRIBER_REPORT, request],
    queryFn: () => adminReportService.getSubscriberReport(request as SubscriberReportRequest),
    enabled: request !== null,
    retry: false,
  });

  return {
    report: reportQuery.data,
    isLoading: reportQuery.isFetching,
    error: reportQuery.error,
  };
};
