import { UserRole } from "@/features/authentication/types";

export type AccountStatus = "active" | "suspended";
export type SignInMethod = "password" | "google";

export interface AdminUser {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  barangay_city: string;
  role: UserRole;
  is_active: boolean;
  sign_in_methods: SignInMethod[];
  email_verified_at: string | null;
  created_at: string;
}

export interface AdminUserList {
  items: AdminUser[];
  total: number;
  page: number;
  page_size: number;
}

export interface AdminUserSummary {
  total_users: number;
  active_users: number;
  suspended_users: number;
  admins: number;
  new_last_7_days: number;
}

export interface AdminUserFilters {
  search: string;
  role: UserRole | "";
  status: AccountStatus | "";
  page: number;
}

export interface AdminUserCreate {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  barangay_city: string;
  role: UserRole;
}

export interface AdminUserUpdate {
  email?: string;
  first_name?: string;
  last_name?: string;
  barangay_city?: string;
  role?: UserRole;
}
