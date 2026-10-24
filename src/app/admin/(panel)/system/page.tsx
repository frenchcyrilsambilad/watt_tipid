"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import { ErrorScreen } from "@/shared/ui/ErrorScreen";
import { FormSelect } from "@/shared/ui/FormSelect";
import {
  AUDIT_CATEGORY_LABELS,
  AUDIT_PAGE_SIZE,
  AuditCategory,
  AuditLogList,
  SystemSettingsForm,
  SystemStatusPanel,
  useAuditLog,
  useSystemOverview,
  useSystemSettings,
} from "@/features/admin";

type Tab = "general" | "security" | "status" | "activity";

const TABS: { id: Tab; label: string }[] = [
  { id: "general", label: "General" },
  { id: "security", label: "Security" },
  { id: "status", label: "Status & backups" },
  { id: "activity", label: "Activity log" },
];

function SettingsTab({ section }: Readonly<{ section: "general" | "security" }>) {
  const { settings, isLoading, error, saveSettings, isSaving, signOutEveryone, isSigningOut } =
    useSystemSettings();
  const [confirmSignOut, setConfirmSignOut] = useState(false);

  if (error) return <ErrorScreen title="Couldn't load system settings" homeHref="/admin" homeLabel="Go to overview" />;
  if (isLoading || !settings) return <Skeleton className="h-80 rounded-2xl" />;

  return (
    <div className="space-y-6">
      {/* Remount after each save so the form starts from the saved values */}
      <SystemSettingsForm
        key={`${section}-${settings.updated_at ?? "default"}`}
        section={section}
        settings={settings}
        isSaving={isSaving}
        onSave={(changes) => saveSettings(changes)}
      />

      {section === "security" && (
        <section className="rounded-2xl border border-destructive/30 bg-destructive/5 p-5 space-y-3">
          <div>
            <h3 className="text-sm font-semibold">Sign everyone out</h3>
            <p className="text-sm text-muted-foreground">
              Ends every session except yours, right away. Use it if an account or
              password may have been exposed. Everyone signs in again normally.
            </p>
            {settings.sessions_revoked_before && (
              <p className="mt-1 text-xs text-muted-foreground">
                Last used{" "}
                {new Date(settings.sessions_revoked_before).toLocaleString("en-PH", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </p>
            )}
          </div>
          <Button
            variant="destructive"
            onClick={() => setConfirmSignOut(true)}
            disabled={isSigningOut}
            className="gap-2 rounded-xl font-semibold"
          >
            <LogOut className="h-4 w-4" />
            {isSigningOut ? "Signing everyone out..." : "Sign everyone out"}
          </Button>
          <ConfirmationDialog
            open={confirmSignOut}
            onOpenChange={setConfirmSignOut}
            title="Sign everyone out?"
            description="Every household and admin except you will be signed out immediately and will need to sign in again."
            onConfirm={() => signOutEveryone()}
            confirmText="Sign everyone out"
          />
        </section>
      )}
    </div>
  );
}

function StatusTab() {
  const {
    overview,
    isLoading,
    isRefreshing,
    error,
    refresh,
    recordBackup,
    isRecordingBackup,
    backupError,
  } = useSystemOverview();

  if (error) return <ErrorScreen title="Error loading system status" />;
  if (isLoading || !overview) return <Skeleton className="h-96 rounded-2xl" />;

  return (
    <SystemStatusPanel
      overview={overview}
      isRefreshing={isRefreshing}
      onRefresh={() => refresh()}
      isRecordingBackup={isRecordingBackup}
      backupError={backupError}
      onRecordBackup={(data, onDone) => recordBackup(data, { onSuccess: onDone })}
    />
  );
}

function ActivityTab() {
  const [category, setCategory] = useState<AuditCategory | "">("");
  const [page, setPage] = useState(1);
  const { entries, total, isLoading, isFetching, error } = useAuditLog(category, page);
  const totalPages = Math.max(1, Math.ceil(total / AUDIT_PAGE_SIZE));

  if (error) return <ErrorScreen title="Error loading the activity log" />;

  return (
    <div className="space-y-4">
      <div className="max-w-xs">
        <FormSelect
          id="audit-category"
          label="Show"
          options={[
            { value: "all", label: "All activity" },
            ...(Object.keys(AUDIT_CATEGORY_LABELS) as AuditCategory[]).map((c) => ({
              value: c,
              label: AUDIT_CATEGORY_LABELS[c],
            })),
          ]}
          value={category || "all"}
          onChange={(e) => {
            setCategory(e.target.value === "all" ? "" : (e.target.value as AuditCategory));
            setPage(1);
          }}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        Kept for a year. Entries never include passwords, codes, tokens or keys.
      </p>
      {isLoading ? (
        <Skeleton className="h-80 rounded-2xl" />
      ) : (
        <div className={cn(isFetching && "opacity-70 transition-opacity")}>
          <AuditLogList entries={entries} />
        </div>
      )}
      {total > AUDIT_PAGE_SIZE && (
        <div className="flex items-center justify-end gap-2 text-sm text-muted-foreground">
          <Button
            variant="outline"
            size="sm"
            className="rounded-lg gap-1"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            <ChevronLeft className="h-4 w-4" />
            Newer
          </Button>
          <span className="tabular-nums px-1">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="rounded-lg gap-1"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Older
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}

function AdminSystemContent() {
  // ?tab=status or ?tab=activity opens that tab (used by links on the admin dashboard)
  const requested = useSearchParams().get("tab");
  const [activeTab, setActiveTab] = useState<Tab>(
    TABS.some((t) => t.id === requested) ? (requested as Tab) : "general",
  );

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col gap-1 border-b border-border/40 pb-6">
        <h1 className="text-3xl font-extrabold tracking-tight">System</h1>
        <p className="text-sm text-muted-foreground">
          Control sign-ups, AI and maintenance, protect sign-in, and check that everything is running.
        </p>
      </div>

      <div role="tablist" aria-label="System sections" className="flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={tab.id === activeTab}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "rounded-xl border px-4 py-2 text-sm font-semibold transition-colors cursor-pointer",
              tab.id === activeTab
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted/50",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "general" && <SettingsTab section="general" />}
      {activeTab === "security" && <SettingsTab section="security" />}
      {activeTab === "status" && <StatusTab />}
      {activeTab === "activity" && <ActivityTab />}
    </div>
  );
}

export default function AdminSystemPage() {
  // useSearchParams needs a Suspense boundary so the page can still be prerendered
  return (
    <Suspense fallback={null}>
      <AdminSystemContent />
    </Suspense>
  );
}
