"use client";

import Link from "next/link";
import { ArrowRight, Megaphone, Receipt, RefreshCw, ToggleRight } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { MetricCard } from "@/features/energy/components/MetricCard";
import { REFERENCE_KEYS, useCurrentRates } from "@/features/energy/hooks/useReferenceData";
import { usePublishedContent } from "@/features/content";
import { CONTENT_KEYS } from "@/features/content/constants/constants";
import { ADMIN_KEYS } from "@/features/admin/constants/constants";
import { useAuthStore } from "@/features/authentication/store/auth.store";
import { SubscriptionOverviewPanel } from "@/features/admin/components/SubscriptionOverviewPanel";
import {
  AdminAttentionPanel,
  AuditLogList,
  buildAttentionItems,
  useAdminUserSummary,
  useAuditLog,
  useSupportSummary,
  useSystemOverview,
  useSystemSettings,
} from "@/features/admin";

const RECENT_ACTIVITY = 5;

const formatDate = (isoDate: string) =>
  new Date(`${isoDate}T00:00:00`).toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

function Panel({
  title,
  icon: Icon,
  href,
  linkLabel,
  children,
}: Readonly<{
  title: string;
  icon: typeof Megaphone;
  href: string;
  linkLabel: string;
  children: React.ReactNode;
}>) {
  return (
    <section className="rounded-2xl border border-border bg-card shadow-xs">
      <div className="flex items-center justify-between gap-3 border-b border-border/60 px-5 py-3">
        <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          <Icon className="h-4 w-4" />
          {title}
        </h2>
        <Link href={href} className="text-xs font-semibold text-primary hover:underline whitespace-nowrap">
          {linkLabel}
        </Link>
      </div>
      <div className="px-5 py-4">{children}</div>
    </section>
  );
}

function Switch({ label, on, onText, offText }: Readonly<{ label: string; on: boolean; onText: string; offText: string }>) {
  return (
    <li className="flex items-center justify-between gap-3 text-sm">
      <span>{label}</span>
      <span
        className={cn(
          "rounded-full px-2.5 py-0.5 text-xs font-semibold",
          on
            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
            : "bg-amber-500/10 text-amber-700 dark:text-amber-300",
        )}
      >
        {on ? onText : offText}
      </span>
    </li>
  );
}

export default function AdminOverviewPage() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const { summary: users, isLoading: usersLoading, error: usersError } = useAdminUserSummary();
  const { summary: support, isLoading: supportLoading, error: supportError } = useSupportSummary();
  const { settings, isLoading: settingsLoading, error: settingsError } = useSystemSettings();
  const { overview, isLoading: overviewLoading, error: overviewError } = useSystemOverview();
  const { entries, isLoading: activityLoading, error: activityError } = useAuditLog("", 1);
  const { items: announcements, isLoading: announcementsLoading, error: announcementsError } = usePublishedContent("announcement");
  const { rates, isLoading: ratesLoading, error: ratesError } = useCurrentRates();

  const unavailable = [
    { name: "account totals", error: usersError },
    { name: "support totals", error: supportError },
    { name: "app settings", error: settingsError },
    { name: "service status", error: overviewError },
    { name: "recent activity", error: activityError },
    { name: "announcements", error: announcementsError },
    { name: "electricity rates", error: ratesError },
  ].filter((section) => section.error).map((section) => section.name);

  const refreshDashboard = () => Promise.all([
    ADMIN_KEYS.USER_SUMMARY,
    ADMIN_KEYS.SUPPORT_SUMMARY,
    ADMIN_KEYS.SYSTEM_SETTINGS,
    ADMIN_KEYS.SYSTEM_OVERVIEW,
    ADMIN_KEYS.AUDIT_LOG,
    ADMIN_KEYS.SUBSCRIPTION_OVERVIEW,
    CONTENT_KEYS.PUBLISHED("announcement"),
    REFERENCE_KEYS.CURRENT_RATES,
  ].map((queryKey) => queryClient.invalidateQueries({ queryKey })));

  const attention = buildAttentionItems(settings, overview, support);
  const waiting = (support?.by_status.open ?? 0) + (support?.by_status.in_progress ?? 0);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col gap-1 border-b border-border/40 pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-extrabold tracking-tight">Admin Overview</h1>
          <Button variant="outline" size="sm" onClick={() => void refreshDashboard()}>
            <RefreshCw className="h-4 w-4" />
            Refresh dashboard
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          Welcome back, {user?.first_name}. Here&apos;s what needs you and what households see right now.
        </p>
      </div>

      {unavailable.length > 0 ? (
        <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm">
          <p className="font-semibold">Some dashboard data could not be loaded.</p>
          <p>Unavailable: {unavailable.join(", ")}. Use Refresh dashboard to try again.</p>
        </div>
      ) : null}

      <AdminAttentionPanel
        items={attention}
        isLoading={settingsLoading || overviewLoading || supportLoading}
        isIncomplete={Boolean(settingsError || overviewError || supportError) || !settings || !overview || !support}
      />

      <SubscriptionOverviewPanel />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {users && support && !usersError && !supportError ? (
          <>
            <MetricCard
              title="Waiting for a reply"
              value={waiting}
              subtext={`${support.by_status.resolved} resolved so far`}
              accentBorderColor={waiting > 0 ? "border-t-sky-500/50" : "border-t-emerald-500/40"}
            />
            <MetricCard
              title="Average rating"
              value={support.average_rating ? `${support.average_rating.toFixed(1)} ★` : "—"}
              subtext={`From ${support.rated_feedback} feedback`}
            />
            <MetricCard
              title="New this week"
              value={users.new_last_7_days}
              subtext={`${users.total_users} accounts in total`}
              accentBorderColor="border-t-emerald-500/40"
            />
            <MetricCard
              title="Suspended"
              value={users.suspended_users}
              subtext={`${users.admins} admin${users.admins === 1 ? "" : "s"}`}
              accentBorderColor={users.suspended_users > 0 ? "border-t-destructive/40" : undefined}
            />
          </>
        ) : usersLoading || supportLoading ? (
          Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-32 rounded-2xl" />)
        ) : (
          <p className="col-span-full text-sm text-muted-foreground">Account and support totals are unavailable.</p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-6 items-start">
        <section className="space-y-3" aria-labelledby="recent-activity">
          <div className="flex items-center justify-between gap-3">
            <h2 id="recent-activity" className="text-xl font-bold tracking-tight">
              Recent activity
            </h2>
            <Link
              href="/admin/system?tab=activity"
              className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
            >
              See all
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {activityLoading ? (
            <Skeleton className="h-40 rounded-2xl" />
          ) : activityError ? (
            <p className="text-sm text-muted-foreground">Recent activity is unavailable.</p>
          ) : (
            <AuditLogList entries={entries.slice(0, RECENT_ACTIVITY)} />
          )}
        </section>

        <div className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight">What households see now</h2>

          <Panel title="Announcements" icon={Megaphone} href="/admin/content" linkLabel="Manage">
            {announcementsLoading ? (
              <Skeleton className="h-10 rounded-lg" />
            ) : announcementsError ? (
              <p className="text-sm text-muted-foreground">Announcements are unavailable.</p>
            ) : announcements.length === 0 ? (
              <p className="text-sm text-muted-foreground">No banner is showing.</p>
            ) : (
              <ul className="space-y-2">
                {announcements.map((a) => (
                  <li key={a.id} className="text-sm">
                    <p className="font-semibold break-words">{a.title}</p>
                    <p className="text-xs text-muted-foreground line-clamp-1">{a.body}</p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Electricity rates" icon={Receipt} href="/admin/reference" linkLabel="Manage">
            {ratesLoading ? (
              <Skeleton className="h-10 rounded-lg" />
            ) : ratesError ? (
              <p className="text-sm text-muted-foreground">Electricity rates are unavailable.</p>
            ) : rates.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No rate published. Households use the rate they typed in Settings.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {rates.map((r) => (
                  <li key={r.provider} className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="font-semibold break-words min-w-0">{r.provider}</span>
                    <span className="tabular-nums text-right shrink-0">
                      ₱{r.rate_php_per_kwh.toFixed(2)}/kWh
                      <span className="ml-1 text-xs text-muted-foreground">since {formatDate(r.effective_from)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="App switches" icon={ToggleRight} href="/admin/system" linkLabel="Change">
            {settingsError ? (
              <p className="text-sm text-muted-foreground">App settings are unavailable.</p>
            ) : settings ? (
              <ul className="space-y-2">
                <Switch label="App" on={!settings.maintenance_mode} onText="Available" offText="Maintenance" />
                <Switch label="AI advisor & tips" on={settings.ai_features_enabled} onText="On" offText="Off" />
                <Switch label="New sign-ups" on={settings.registration_open} onText="Open" offText="Closed" />
              </ul>
            ) : (
              <Skeleton className="h-20 rounded-lg" />
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
