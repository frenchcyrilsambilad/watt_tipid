import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "react-toastify";
import { SYSTEM_STATUS_KEY } from "@/features/system";
import { adminSystemService } from "../services/adminSystem.service";
import { ADMIN_KEYS } from "../constants/constants";
import { toFormErrorText } from "../utils/errors";
import {
  AuditCategory,
  BackupRecordInput,
  SystemSettingsUpdate,
} from "../types/system.types";

export const useSystemSettings = () => {
  const queryClient = useQueryClient();

  const settingsQuery = useQuery({
    queryKey: ADMIN_KEYS.SYSTEM_SETTINGS,
    queryFn: () => adminSystemService.getSettings(),
  });

  const refreshRelated = () => {
    queryClient.invalidateQueries({ queryKey: ADMIN_KEYS.SYSTEM_SETTINGS });
    queryClient.invalidateQueries({ queryKey: ADMIN_KEYS.AUDIT_LOG });
    // The household app reads these switches too
    queryClient.invalidateQueries({ queryKey: SYSTEM_STATUS_KEY });
  };

  const updateMutation = useMutation({
    mutationFn: (data: SystemSettingsUpdate) => adminSystemService.updateSettings(data),
    onSuccess: () => {
      refreshRelated();
      toast.success("Settings saved");
    },
    onError: (error) => toast.error(toFormErrorText(error) ?? "Couldn't save the settings."),
  });

  const signOutMutation = useMutation({
    mutationFn: () => adminSystemService.signOutEveryone(),
    onSuccess: (result) => {
      refreshRelated();
      toast.success(
        `Everyone else is signed out (${result.sessions_revoked} active session${result.sessions_revoked === 1 ? "" : "s"} ended)`,
      );
    },
    onError: (error) => toast.error(toFormErrorText(error) ?? "Couldn't sign everyone out."),
  });

  return {
    settings: settingsQuery.data,
    isLoading: settingsQuery.isLoading,
    error: settingsQuery.error,

    saveSettings: updateMutation.mutate,
    isSaving: updateMutation.isPending,

    signOutEveryone: signOutMutation.mutate,
    isSigningOut: signOutMutation.isPending,
  };
};

export const useSystemOverview = () => {
  const queryClient = useQueryClient();

  const overviewQuery = useQuery({
    queryKey: ADMIN_KEYS.SYSTEM_OVERVIEW,
    queryFn: () => adminSystemService.getOverview(),
  });

  const backupMutation = useMutation({
    mutationFn: (data: BackupRecordInput) => adminSystemService.recordBackup(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ADMIN_KEYS.SYSTEM_OVERVIEW });
      queryClient.invalidateQueries({ queryKey: ADMIN_KEYS.AUDIT_LOG });
      toast.success("Backup recorded");
    },
  });

  return {
    overview: overviewQuery.data,
    isLoading: overviewQuery.isLoading,
    isRefreshing: overviewQuery.isFetching,
    error: overviewQuery.error,
    refresh: overviewQuery.refetch,

    recordBackup: backupMutation.mutate,
    isRecordingBackup: backupMutation.isPending,
    backupError: backupMutation.error,
    resetBackup: backupMutation.reset,
  };
};

export const useAuditLog = (category: AuditCategory | "", page: number) => {
  const logQuery = useQuery({
    queryKey: [...ADMIN_KEYS.AUDIT_LOG, category, page],
    queryFn: () => adminSystemService.getAuditLog(category, page),
    placeholderData: keepPreviousData,
  });

  return {
    entries: logQuery.data?.items ?? [],
    total: logQuery.data?.total ?? 0,
    isLoading: logQuery.isLoading,
    isFetching: logQuery.isFetching,
    error: logQuery.error,
  };
};
