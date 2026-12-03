"use client";

import Link from "next/link";
import { Ban, Pencil, RotateCcw, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ROLE_LABELS } from "../constants/constants";
import { AdminUser } from "../types/types";
import type { CurrentPlan } from "../hooks/useAdminSubscriptions";

interface AdminUserTableProps {
  users: AdminUser[];
  currentUserId?: string;
  isFiltered: boolean;
  onEdit: (user: AdminUser) => void;
  onToggleActive: (user: AdminUser) => void;
  onDelete: (user: AdminUser) => void;
  /** Current plan per household, keyed by user id */
  plans?: Record<string, CurrentPlan>;
}

const formatJoined = (value: string) =>
  new Date(value).toLocaleDateString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

function RoleBadge({ role }: Readonly<{ role: AdminUser["role"] }>) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
        role === "admin"
          ? "bg-primary/10 text-primary"
          : "bg-muted text-muted-foreground",
      )}
    >
      {ROLE_LABELS[role]}
    </span>
  );
}

const PLAN_STYLES: Record<string, string> = {
  premium: "bg-primary/15 text-primary",
  standard: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  free: "bg-muted text-muted-foreground",
};

function PlanBadge({ user, plan }: Readonly<{ user: AdminUser; plan?: CurrentPlan }>) {
  if (user.role !== "user") return <span className="text-xs text-muted-foreground">—</span>;
  if (!plan) return <span className="text-xs text-muted-foreground">…</span>;
  return (
    <span className="inline-flex flex-col gap-0.5">
      <span
        className={cn(
          "inline-flex w-fit items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
          PLAN_STYLES[plan.plan_code] ?? PLAN_STYLES.free,
        )}
      >
        {plan.plan_name}
      </span>
      {plan.period_end && (
        <span className="text-xs text-muted-foreground whitespace-nowrap">
          {plan.days_remaining} {plan.days_remaining === 1 ? "day" : "days"} left
        </span>
      )}
    </span>
  );
}

function StatusBadge({ isActive }: Readonly<{ isActive: boolean }>) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs font-medium",
        isActive ? "text-emerald-600 dark:text-emerald-400" : "text-destructive",
      )}
    >
      <span
        className={cn(
          "size-2 rounded-full shrink-0",
          isActive ? "bg-emerald-500" : "bg-destructive",
        )}
      />
      {isActive ? "Active" : "Suspended"}
    </span>
  );
}

function RowActions({
  user,
  isSelf,
  onEdit,
  onToggleActive,
  onDelete,
}: Readonly<{
  user: AdminUser;
  isSelf: boolean;
  onEdit: (user: AdminUser) => void;
  onToggleActive: (user: AdminUser) => void;
  onDelete: (user: AdminUser) => void;
}>) {
  const selfHint = "You can't do this to your own account";

  return (
    <div className="flex items-center justify-center gap-1">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => onEdit(user)}
        className="h-8 w-8 p-0 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
        title="Edit"
        aria-label={`Edit ${user.email}`}
      >
        <Pencil className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => onToggleActive(user)}
        disabled={isSelf}
        className="h-8 w-8 p-0 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
        title={isSelf ? selfHint : user.is_active ? "Suspend" : "Reactivate"}
        aria-label={`${user.is_active ? "Suspend" : "Reactivate"} ${user.email}`}
      >
        {user.is_active ? (
          <Ban className="h-4 w-4" />
        ) : (
          <RotateCcw className="h-4 w-4" />
        )}
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => onDelete(user)}
        disabled={isSelf}
        className="h-8 w-8 p-0 rounded-lg text-muted-foreground hover:text-destructive cursor-pointer"
        title={isSelf ? selfHint : "Delete"}
        aria-label={`Delete ${user.email}`}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );
}

export function AdminUserTable({
  users,
  currentUserId,
  isFiltered,
  onEdit,
  onToggleActive,
  onDelete,
  plans = {},
}: Readonly<AdminUserTableProps>) {
  if (users.length === 0) {
    return (
      <div className="rounded-2xl border border-border shadow-xs bg-card px-6 py-12 text-center">
        <div className="flex flex-col items-center gap-2">
          <Users className="h-10 w-10 text-muted-foreground/50" />
          <span className="text-sm font-semibold text-foreground uppercase tracking-wider">
            {isFiltered ? "No matching accounts" : "No accounts yet"}
          </span>
          <span className="text-xs text-muted-foreground">
            {isFiltered
              ? "Try a different search or clear the filters."
              : "Accounts appear here once households register."}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border shadow-xs bg-card">
      <div className="hidden lg:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b text-xs uppercase tracking-wider text-muted-foreground/70 bg-muted/30">
              <th className="px-5 py-3.5 font-semibold">Name</th>
              <th className="px-5 py-3.5 font-semibold">Email</th>
              <th className="hidden xl:table-cell px-5 py-3.5 font-semibold">Location</th>
              <th className="px-5 py-3.5 font-semibold">Role</th>
              <th className="px-5 py-3.5 font-semibold">Plan</th>
              <th className="px-5 py-3.5 font-semibold">Status</th>
              <th className="hidden xl:table-cell px-5 py-3.5 font-semibold">Joined</th>
              <th className="px-5 py-3.5 text-center font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/50 text-sm text-foreground">
            {users.map((user) => (
              <tr
                key={user.id}
                className={cn(
                  "transition-colors hover:bg-muted/40",
                  !user.is_active && "opacity-60",
                )}
              >
                <td className="px-5 py-4 font-semibold whitespace-nowrap">
                  <Link
                    href={`/admin/users/${user.id}`}
                    className="hover:text-primary hover:underline underline-offset-4"
                    title="View household data"
                  >
                    {user.first_name} {user.last_name}
                  </Link>
                  {user.id === currentUserId && (
                    <span className="ml-2 text-xs font-medium text-muted-foreground">
                      (you)
                    </span>
                  )}
                </td>
                <td className="px-5 py-4 text-muted-foreground whitespace-nowrap">
                  {user.email}
                </td>
                <td className="hidden xl:table-cell px-5 py-4 text-muted-foreground">
                  {user.barangay_city || "—"}
                </td>
                <td className="px-5 py-4">
                  <RoleBadge role={user.role} />
                </td>
                <td className="px-5 py-4">
                  <PlanBadge user={user} plan={plans[user.id]} />
                </td>
                <td className="px-5 py-4 whitespace-nowrap">
                  <StatusBadge isActive={user.is_active} />
                </td>
                <td className="hidden xl:table-cell px-5 py-4 text-muted-foreground tabular-nums whitespace-nowrap">
                  {formatJoined(user.created_at)}
                </td>
                <td className="px-5 py-4">
                  <RowActions
                    user={user}
                    isSelf={user.id === currentUserId}
                    onEdit={onEdit}
                    onToggleActive={onToggleActive}
                    onDelete={onDelete}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="lg:hidden divide-y divide-border/60">
        {users.map((user) => (
          <div
            key={user.id}
            className={cn("p-4 flex flex-col gap-3", !user.is_active && "opacity-60")}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-sm">
                  <Link
                    href={`/admin/users/${user.id}`}
                    className="hover:text-primary hover:underline underline-offset-4"
                  >
                    {user.first_name} {user.last_name}
                  </Link>
                  {user.id === currentUserId && (
                    <span className="ml-1 text-xs font-medium text-muted-foreground">
                      (you)
                    </span>
                  )}
                </p>
                <p className="text-xs text-muted-foreground break-all">
                  {user.email}
                </p>
              </div>
              <RoleBadge role={user.role} />
            </div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-col gap-1">
                {user.role === "user" && <PlanBadge user={user} plan={plans[user.id]} />}
                <StatusBadge isActive={user.is_active} />
                <span className="text-xs text-muted-foreground">
                  Joined {formatJoined(user.created_at)}
                </span>
              </div>
              <RowActions
                user={user}
                isSelf={user.id === currentUserId}
                onEdit={onEdit}
                onToggleActive={onToggleActive}
                onDelete={onDelete}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
