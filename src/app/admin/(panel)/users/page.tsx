"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { FormSelect } from "@/shared/ui/FormSelect";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import { ErrorScreen } from "@/shared/ui/ErrorScreen";
import { useAuthStore } from "@/features/authentication/store/auth.store";
import {
  ADMIN_USERS_PAGE_SIZE,
  AdminUser,
  AdminUserCreate,
  AdminUserFilters,
  AdminUserFormDialog,
  AdminUserTable,
  AdminUserUpdate,
  useAdminUsers,
} from "@/features/admin";

const ROLE_FILTER_OPTIONS = [
  { value: "all", label: "All roles" },
  { value: "user", label: "Household" },
  { value: "admin", label: "Admin" },
];

const STATUS_FILTER_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "suspended", label: "Suspended" },
];

export default function AdminUsersPage() {
  const { user: currentUser } = useAuthStore();

  const [searchInput, setSearchInput] = useState("");
  const [filters, setFilters] = useState<AdminUserFilters>({
    search: "",
    role: "",
    status: "",
    page: 1,
  });

  // Wait for typing to pause before searching
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) =>
        prev.search === searchInput.trim()
          ? prev
          : { ...prev, search: searchInput.trim(), page: 1 },
      );
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const {
    users,
    total,
    isLoading,
    isFetching,
    error,
    createUser,
    isCreating,
    createError,
    resetCreate,
    updateUser,
    isUpdating,
    updateError,
    resetUpdate,
    setUserActive,
    deleteUser,
  } = useAdminUsers(filters);

  const [isAdding, setIsAdding] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [statusTarget, setStatusTarget] = useState<AdminUser | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null);

  const totalPages = Math.max(1, Math.ceil(total / ADMIN_USERS_PAGE_SIZE));
  const firstShown = total === 0 ? 0 : (filters.page - 1) * ADMIN_USERS_PAGE_SIZE + 1;
  const lastShown = Math.min(filters.page * ADMIN_USERS_PAGE_SIZE, total);
  const isFiltered = Boolean(filters.search || filters.role || filters.status);

  if (error) {
    return <ErrorScreen title="Error loading user accounts" />;
  }

  const closeForm = () => {
    setIsAdding(false);
    setEditingUser(null);
    resetCreate();
    resetUpdate();
  };

  const handleCreate = (data: AdminUserCreate) => {
    createUser(data, { onSuccess: closeForm });
  };

  const handleUpdate = (id: string, data: AdminUserUpdate) => {
    updateUser({ id, data }, { onSuccess: closeForm });
  };

  const handleConfirmStatus = () => {
    if (statusTarget) {
      setUserActive({ id: statusTarget.id, isActive: !statusTarget.is_active });
      setStatusTarget(null);
    }
  };

  const handleConfirmDelete = () => {
    if (deleteTarget) {
      deleteUser(deleteTarget.id);
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/40 pb-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-extrabold tracking-tight">User Accounts</h1>
          <p className="text-sm text-muted-foreground">
            Manage who can use WattTipid and who has admin access.
          </p>
        </div>

        <Button
          onClick={() => setIsAdding(true)}
          className="shrink-0 self-start sm:self-auto font-semibold gap-2 rounded-xl"
        >
          <Plus className="h-4 w-4" />
          <span>Add Account</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)] gap-4 items-end">
        <div className="space-y-2">
          <Label htmlFor="admin-users-search">Search</Label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input
              id="admin-users-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Name or email"
              className="h-10 pl-9 rounded-md border-primary/20"
            />
          </div>
        </div>
        <FormSelect
          id="admin-users-role"
          label="Role"
          options={ROLE_FILTER_OPTIONS}
          value={filters.role || "all"}
          onChange={(e) =>
            setFilters((prev) => ({
              ...prev,
              role: e.target.value === "all" ? "" : (e.target.value as AdminUserFilters["role"]),
              page: 1,
            }))
          }
        />
        <FormSelect
          id="admin-users-status"
          label="Status"
          options={STATUS_FILTER_OPTIONS}
          value={filters.status || "all"}
          onChange={(e) =>
            setFilters((prev) => ({
              ...prev,
              status:
                e.target.value === "all" ? "" : (e.target.value as AdminUserFilters["status"]),
              page: 1,
            }))
          }
        />
      </div>

      {isLoading ? (
        <Skeleton className="h-80 rounded-2xl" />
      ) : (
        <div className={isFetching ? "opacity-70 transition-opacity" : undefined}>
          <AdminUserTable
            users={users}
            currentUserId={currentUser?.id}
            isFiltered={isFiltered}
            onEdit={setEditingUser}
            onToggleActive={setStatusTarget}
            onDelete={setDeleteTarget}
          />
        </div>
      )}

      {total > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-muted-foreground">
          <span className="tabular-nums">
            Showing {firstShown}–{lastShown} of {total}
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="rounded-lg gap-1"
              disabled={filters.page <= 1}
              onClick={() => setFilters((prev) => ({ ...prev, page: prev.page - 1 }))}
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>
            <span className="tabular-nums px-1">
              Page {filters.page} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              className="rounded-lg gap-1"
              disabled={filters.page >= totalPages}
              onClick={() => setFilters((prev) => ({ ...prev, page: prev.page + 1 }))}
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      <AdminUserFormDialog
        open={isAdding || editingUser !== null}
        onOpenChange={(open) => !open && closeForm()}
        user={editingUser}
        isSelf={editingUser?.id === currentUser?.id}
        isSubmitting={isCreating || isUpdating}
        submitError={editingUser ? updateError : createError}
        onCreate={handleCreate}
        onUpdate={handleUpdate}
      />

      <ConfirmationDialog
        open={statusTarget !== null}
        onOpenChange={(open) => !open && setStatusTarget(null)}
        title={statusTarget?.is_active ? "Suspend account" : "Reactivate account"}
        description={
          statusTarget?.is_active
            ? `${statusTarget.email} will be signed out right away and won't be able to sign in until you reactivate the account. Their data is kept.`
            : `${statusTarget?.email ?? "This account"} will be able to sign in again.`
        }
        onConfirm={handleConfirmStatus}
        confirmText={statusTarget?.is_active ? "Suspend" : "Reactivate"}
      />

      <ConfirmationDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete account"
        description={`This permanently deletes ${deleteTarget?.email ?? "this account"} and all of its appliances, bill history and saving tips. This can't be undone. To block access but keep the data, suspend the account instead.`}
        onConfirm={handleConfirmDelete}
        confirmText="Delete permanently"
      />
    </div>
  );
}
