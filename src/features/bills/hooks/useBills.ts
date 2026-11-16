import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { billService } from "../services/bill.service";
import { BillInput } from "../types";

export const BILL_KEYS = { BILLS: ["bills"] } as const;

export const useBills = (forReport = false) => {
  const queryClient = useQueryClient();

  const billsQuery = useQuery({
    queryKey: forReport ? [...BILL_KEYS.BILLS, "report"] : BILL_KEYS.BILLS,
    queryFn: () => billService.getBills(forReport),
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: BILL_KEYS.BILLS });
    // A saved bill becomes that month's record in the dashboard trend
    queryClient.invalidateQueries({ queryKey: ["dashboardSummary"] });
    // Savings Tips use the latest bill as context
    queryClient.invalidateQueries({ queryKey: ["savingTips"] });
    queryClient.invalidateQueries({ queryKey: ["savingTipsSummary"] });
    queryClient.invalidateQueries({ queryKey: ["savingTipsAnalysisStatus"] });
  };

  const extractMutation = useMutation({
    mutationFn: (file: File) => billService.extract(file),
  });

  const saveMutation = useMutation({
    mutationFn: (data: BillInput) => billService.saveBill(data),
    onSuccess: (bill) => {
      refresh();
      const month = new Date(`${bill.billing_month}-01T00:00:00`).toLocaleDateString("en-PH", {
        month: "long",
        year: "numeric",
      });
      toast.success(`${month} bill saved`);
      if (bill.history_sync_pending) {
        toast.info("Your bill is saved. The dashboard chart will catch up shortly.");
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => billService.deleteBill(id),
    onSuccess: () => {
      refresh();
      toast.success("Bill deleted");
    },
    onError: () => toast.error("Couldn't delete the bill. Please try again."),
  });

  return {
    bills: billsQuery.data ?? [],
    isLoading: billsQuery.isLoading,
    error: billsQuery.error,

    extract: extractMutation.mutate,
    isExtracting: extractMutation.isPending,
    extractError: extractMutation.error,
    resetExtract: extractMutation.reset,

    saveBill: saveMutation.mutate,
    isSaving: saveMutation.isPending,
    saveError: saveMutation.error,
    resetSave: saveMutation.reset,

    deleteBill: deleteMutation.mutate,
  };
};
