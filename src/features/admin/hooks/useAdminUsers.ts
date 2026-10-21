import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "react-toastify";
import { getAxiosErrorMessage } from "@/shared/utils/error";
import { adminUserService } from "../services/adminUser.service";
import { ADMIN_KEYS } from "../constants/constants";
import {
  AdminUserCreate,
  AdminUserFilters,
  AdminUserUpdate,
} from "../types/types";

export const useAdminUserSummary = () => {
  const summaryQuery = useQuery({
    queryKey: ADMIN_KEYS.USER_SUMMARY,
    queryFn: () => adminUserService.getSummary(),
  });

  return {
    summary: summaryQuery.data,
    isLoading: summaryQuery.isLoading,
    error: summaryQuery.error,
  };
};

export const useAdminUsers = (filters: AdminUserFilters) => {
  const queryClient = useQueryClient();

  const usersQuery = useQuery({
    queryKey: [...ADMIN_KEYS.USERS, filters],
    queryFn: () => adminUserService.getUsers(filters),
    placeholderData: keepPreviousData,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ADMIN_KEYS.USERS });
    queryClient.invalidateQueries({ queryKey: ADMIN_KEYS.USER_SUMMARY });
  };

  const showError = (fallback: string) => (error: unknown) => {
    toast.error(getAxiosErrorMessage(error) || fallback);
  };

  const createMutation = useMutation({
    mutationFn: (data: AdminUserCreate) => adminUserService.createUser(data),
    onSuccess: (user) => {
      invalidate();
      toast.success(`Account created for ${user.email}`);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: AdminUserUpdate }) =>
      adminUserService.updateUser(id, data),
    onSuccess: () => {
      invalidate();
      toast.success("Account updated");
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      adminUserService.setUserActive(id, isActive),
    onSuccess: (user) => {
      invalidate();
      toast.success(
        user.is_active
          ? `${user.email} can sign in again`
          : `${user.email} is suspended and signed out`,
      );
    },
    onError: showError("Couldn't change the account status."),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminUserService.deleteUser(id),
    onSuccess: () => {
      invalidate();
      toast.success("Account and its records deleted");
    },
    onError: showError("Couldn't delete the account."),
  });

  return {
    users: usersQuery.data?.items ?? [],
    total: usersQuery.data?.total ?? 0,
    isLoading: usersQuery.isLoading,
    isFetching: usersQuery.isFetching,
    error: usersQuery.error,

    createUser: createMutation.mutate,
    isCreating: createMutation.isPending,
    createError: createMutation.error,
    resetCreate: createMutation.reset,

    updateUser: updateMutation.mutate,
    isUpdating: updateMutation.isPending,
    updateError: updateMutation.error,
    resetUpdate: updateMutation.reset,

    setUserActive: statusMutation.mutate,
    isChangingStatus: statusMutation.isPending,

    deleteUser: deleteMutation.mutate,
    isDeleting: deleteMutation.isPending,
  };
};
