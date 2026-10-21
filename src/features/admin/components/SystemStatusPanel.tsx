"use client";

import { FormEvent, useState } from "react";
import { CircleCheck, CircleX, DatabaseBackup, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormError } from "@/shared/ui/FormError";
import { FormInput } from "@/shared/ui/FormInput";
import { getLocalYearMonth } from "@/shared/utils/date";
import { cn } from "@/lib/utils";
import { toFormErrorText } from "../utils/errors";
import { BackupRecordInput, SystemOverview } from "../types/system.types";

const todayLocal = () => `${getLocalYearMonth()}-${String(new Date().getDate()).padStart(2, "0")}`;

const formatDate = (isoDate: string) =>
  new Date(`${isoDate}T00:00:00`).toLocaleDateString("en-PH", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

function StatusIcon({ ok }: Readonly<{ ok: boolean }>) {
  return ok ? (
    <CircleCheck className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-label="OK" />
  ) : (
    <CircleX className="h-5 w-5 shrink-0 text-destructive" aria-label="Problem" />
  );
}

function Panel({ title, children }: Readonly<{ title: string; children: React.ReactNode }>) {
  return (
    <section className="rounded-2xl border border-border bg-card shadow-xs">
      <h3 className="border-b border-border/60 px-5 py-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
        {title}
      </h3>
      {children}
    </section>
  );
}

interface SystemStatusPanelProps {
  overview: SystemOverview;
  isRefreshing: boolean;
  onRefresh: () => void;
  isRecordingBackup: boolean;
  backupError: unknown;
  onRecordBackup: (data: BackupRecordInput, onDone: () => void) => void;
}

export function SystemStatusPanel({
  overview,
  isRefreshing,
  onRefresh,
  isRecordingBackup,
  backupError,
  onRecordBackup,
}: Readonly<SystemStatusPanelProps>) {
  const [backupDate, setBackupDate] = useState(todayLocal());
  const [backupNote, setBackupNote] = useState("");
  const { backup } = overview;

  const submitBackup = (event: FormEvent) => {
    event.preventDefault();
    if (!backupDate || !backupNote.trim()) return;
    onRecordBackup({ backed_up_on: backupDate, note: backupNote.trim() }, () => setBackupNote(""));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          <span className="font-semibold text-foreground capitalize">{overview.environment}</span>
          {" · version "}
          <span className="font-mono text-foreground">{overview.version}</span>
        </p>
        <Button
          variant="outline"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="self-start sm:self-auto gap-2 rounded-xl"
        >
          <RefreshCw className={cn("h-4 w-4", isRefreshing && "animate-spin")} />
          Check again
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Panel title="Services">
          <ul className="divide-y divide-border/60">
            {overview.services.map((service) => (
              <li key={service.name} className="flex items-start gap-3 px-5 py-3.5">
                <StatusIcon ok={service.reachable} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">
                    {service.name}
                    {service.latency_ms !== null && (
                      <span className="ml-2 text-xs font-medium text-muted-foreground tabular-nums">
                        {service.latency_ms} ms
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground break-all">{service.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Integrations (secrets hidden)">
          <ul className="divide-y divide-border/60">
            {overview.integrations.map((integration) => (
              <li key={integration.name} className="flex items-start gap-3 px-5 py-3.5">
                <StatusIcon ok={integration.configured} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{integration.name}</p>
                  <p className="text-xs text-muted-foreground break-all">{integration.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel title="Backups">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 p-5">
          <div className="flex items-start gap-3">
            <DatabaseBackup className="h-5 w-5 shrink-0 text-muted-foreground mt-0.5" />
            <div className="space-y-1 text-sm">
              {backup.last_backup_on ? (
                <>
                  <p className="font-semibold">Last backup: {formatDate(backup.last_backup_on)}</p>
                  {backup.note && <p className="text-muted-foreground">{backup.note}</p>}
                  <p className="text-xs text-muted-foreground">Recorded by {backup.recorded_by}</p>
                </>
              ) : (
                <p className="font-semibold text-amber-700 dark:text-amber-300">No backup recorded yet</p>
              )}
              <p className="text-xs text-muted-foreground">
                MongoDB Atlas free clusters (M0) don&apos;t take automatic backups. Export the
                database with <code className="font-mono">mongodump</code>, store the file
                somewhere safe, then record it here.
              </p>
            </div>
          </div>
          <form onSubmit={submitBackup} className="space-y-3" aria-label="Record a backup">
            <FormError message={toFormErrorText(backupError)} />
            <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)] gap-3">
              <FormInput
                id="backup-date"
                type="date"
                label="Backup date"
                value={backupDate}
                max={todayLocal()}
                onChange={(e) => setBackupDate(e.target.value)}
              />
              <FormInput
                id="backup-note"
                label="Where it's stored"
                placeholder="mongodump in the team Google Drive"
                value={backupNote}
                maxLength={300}
                onChange={(e) => setBackupNote(e.target.value)}
              />
            </div>
            <Button
              type="submit"
              variant="outline"
              disabled={isRecordingBackup || !backupNote.trim() || !backupDate}
              className="rounded-xl font-semibold"
            >
              {isRecordingBackup ? "Recording..." : "Record backup"}
            </Button>
          </form>
        </div>
      </Panel>

      <Panel title="Records in the database">
        <dl className="grid grid-cols-2 sm:grid-cols-3 gap-px bg-border/60 rounded-b-2xl overflow-hidden">
          {overview.collections.map((collection, index, all) => (
            <div
              key={collection.name}
              className={cn(
                "bg-card px-5 py-3",
                // Fill the last row on phones when the count is odd
                index === all.length - 1 && all.length % 2 === 1 && "col-span-2 sm:col-span-1",
              )}
            >
              <dt className="text-xs text-muted-foreground font-mono break-all">{collection.name}</dt>
              <dd className="text-lg font-bold tabular-nums">
                {collection.documents.toLocaleString("en-PH")}
              </dd>
            </div>
          ))}
        </dl>
      </Panel>
    </div>
  );
}
