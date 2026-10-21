"use client";

import Link from "next/link";
import { ArrowRight, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { MetricCard } from "@/features/energy/components/MetricCard";
import { useAdminUserSummary } from "@/features/admin";
import { useAuthStore } from "@/features/authentication/store/auth.store";
import { ErrorScreen } from "@/shared/ui/ErrorScreen";

export default function AdminOverviewPage() {
  const { user } = useAuthStore();
  const { summary, isLoading, error } = useAdminUserSummary();

  if (error) {
    return <ErrorScreen title="Error loading the admin overview" />;
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div className="flex flex-col gap-1 border-b border-border/40 pb-6">
        <h1 className="text-3xl font-extrabold tracking-tight">Admin Overview</h1>
        <p className="text-sm text-muted-foreground">
          Welcome back, {user?.first_name}. Here is the state of WattTipid accounts.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {isLoading || !summary ? (
          Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))
        ) : (
          <>
            <MetricCard
              title="Total accounts"
              value={summary.total_users}
              subtext={`${summary.new_last_7_days} joined in the last 7 days`}
            />
            <MetricCard
              title="Active"
              value={summary.active_users}
              subtext="Can sign in and use the app"
              accentBorderColor="border-t-emerald-500/40"
            />
            <MetricCard
              title="Suspended"
              value={summary.suspended_users}
              subtext="Blocked from signing in"
              accentBorderColor="border-t-destructive/40"
            />
            <MetricCard
              title="Admins"
              value={summary.admins}
              subtext="Accounts with admin access"
            />
          </>
        )}
      </div>

      <Card className="rounded-2xl shadow-sm">
        <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="font-semibold">User accounts</p>
              <p className="text-sm text-muted-foreground">
                Search, add, edit, suspend or delete household and admin accounts.
              </p>
            </div>
          </div>
          <Link
            href="/admin/users"
            className="inline-flex items-center gap-2 self-start sm:self-auto rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Manage accounts
            <ArrowRight className="h-4 w-4" />
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
