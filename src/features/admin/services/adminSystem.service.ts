import { apiClient } from "@/shared/api";
import {
  AuditCategory,
  AuditLogPage,
  BackupRecordInput,
  BackupStatus,
  SystemOverview,
  SystemSettings,
  SystemSettingsUpdate,
} from "../types/system.types";

export const AUDIT_PAGE_SIZE = 25;

export const adminSystemService = {
  async getSettings(): Promise<SystemSettings> {
    const response = await apiClient.get<SystemSettings>("/admin/system/settings");
    return response.data;
  },

  async updateSettings(data: SystemSettingsUpdate): Promise<SystemSettings> {
    const response = await apiClient.put<SystemSettings>("/admin/system/settings", data);
    return response.data;
  },

  async signOutEveryone(): Promise<{ sessions_revoked: number }> {
    const response = await apiClient.post<{ sessions_revoked: number }>(
      "/admin/system/sign-out-everyone",
    );
    return response.data;
  },

  async getOverview(): Promise<SystemOverview> {
    const response = await apiClient.get<SystemOverview>("/admin/system/overview");
    return response.data;
  },

  async recordBackup(data: BackupRecordInput): Promise<BackupStatus> {
    const response = await apiClient.post<BackupStatus>("/admin/system/backups", data);
    return response.data;
  },

  async getAuditLog(category: AuditCategory | "", page: number): Promise<AuditLogPage> {
    const response = await apiClient.get<AuditLogPage>("/admin/system/audit-logs", {
      params: { category: category || undefined, page, page_size: AUDIT_PAGE_SIZE },
    });
    return response.data;
  },
};
