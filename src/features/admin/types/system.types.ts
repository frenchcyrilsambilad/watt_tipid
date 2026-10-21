export interface SystemSettings {
  registration_open: boolean;
  ai_features_enabled: boolean;
  maintenance_mode: boolean;
  maintenance_message: string;
  login_lockout_enabled: boolean;
  login_max_attempts: number;
  login_lockout_minutes: number;
  sessions_revoked_before: string | null;
  updated_at: string | null;
}

export type SystemSettingsUpdate = Partial<
  Omit<SystemSettings, "sessions_revoked_before" | "updated_at">
>;

export interface ServiceStatus {
  name: string;
  reachable: boolean;
  latency_ms: number | null;
  detail: string;
}

export interface IntegrationStatus {
  name: string;
  configured: boolean;
  detail: string;
}

export interface BackupStatus {
  last_backup_on: string | null;
  recorded_by: string | null;
  recorded_at: string | null;
  note: string | null;
}

export interface SystemOverview {
  environment: string;
  version: string;
  services: ServiceStatus[];
  integrations: IntegrationStatus[];
  collections: { name: string; documents: number }[];
  backup: BackupStatus;
}

export type AuditCategory =
  | "accounts"
  | "content"
  | "reference"
  | "household_data"
  | "settings"
  | "security"
  | "backup"
  | "support";

export interface AuditLogEntry {
  id: string;
  category: AuditCategory;
  action: string;
  summary: string;
  actor_email: string | null;
  target_id: string | null;
  created_at: string;
}

export interface AuditLogPage {
  items: AuditLogEntry[];
  total: number;
  page: number;
  page_size: number;
}

export interface BackupRecordInput {
  backed_up_on: string;
  note: string;
}
