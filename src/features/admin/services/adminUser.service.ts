import { apiClient } from "@/shared/api";
import { ADMIN_USERS_PAGE_SIZE } from "../constants/constants";
import {
  AdminUser,
  AdminUserCreate,
  AdminUserFilters,
  AdminUserList,
  AdminUserSummary,
  AdminUserUpdate,
} from "../types/types";

export const adminUserService = {
  async getSummary(): Promise<AdminUserSummary> {
    const response = await apiClient.get<AdminUserSummary>(
      "/admin/users/summary",
    );
    return response.data;
  },

  async getUsers(filters: AdminUserFilters): Promise<AdminUserList> {
    const response = await apiClient.get<AdminUserList>("/admin/users", {
      params: {
        search: filters.search || undefined,
        role: filters.role || undefined,
        status: filters.status || undefined,
        page: filters.page,
        page_size: ADMIN_USERS_PAGE_SIZE,
      },
    });
    return response.data;
  },

  async createUser(data: AdminUserCreate): Promise<AdminUser> {
    const response = await apiClient.post<AdminUser>("/admin/users", data);
    return response.data;
  },

  async updateUser(id: string, data: AdminUserUpdate): Promise<AdminUser> {
    const response = await apiClient.put<AdminUser>(`/admin/users/${id}`, data);
    return response.data;
  },

  async setUserActive(id: string, isActive: boolean): Promise<AdminUser> {
    const response = await apiClient.put<AdminUser>(
      `/admin/users/${id}/status`,
      { is_active: isActive },
    );
    return response.data;
  },

  async deleteUser(id: string): Promise<{ message: string }> {
    const response = await apiClient.delete<{ message: string }>(
      `/admin/users/${id}`,
    );
    return response.data;
  },
};
