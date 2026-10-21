"use client";

import { ScrollText } from "lucide-react";
import { cn } from "@/lib/utils";
import { AuditCategory, AuditLogEntry } from "../types/system.types";

export const AUDIT_CATEGORY_LABELS: Record<AuditCategory, string> = {
  accounts: "Accounts",
  content: "Content",
  reference: "Appliances & rates",
  household_data: "Household data",
  settings: "Settings",
  security: "Security",
  backup: "Backups",
  support: "Help & support",
};

const CATEGORY_STYLES: Partial<Record<AuditCategory, string>> = {
  security: "bg-destructive/10 text-destructive",
  settings: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  backup: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
};

const formatTime = (iso: string) =>
  new Date(iso).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" });

export function AuditLogList({ entries }: Readonly<{ entries: AuditLogEntry[] }>) {
  if (entries.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card px-6 py-12 text-center">
        <ScrollText className="h-10 w-10 text-muted-foreground/50" />
        <span className="text-sm font-semibold uppercase tracking-wider">No activity yet</span>
        <span className="text-xs text-muted-foreground">
          Admin actions and security events appear here.
        </span>
      </div>
    );
  }

  return (
    <ol className="rounded-2xl border border-border bg-card shadow-xs divide-y divide-border/60">
      {entries.map((entry) => (
        <li
          key={entry.id}
          className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-4 px-5 py-3.5"
        >
          <time
            dateTime={entry.created_at}
            className="text-xs text-muted-foreground tabular-nums sm:w-40 shrink-0 sm:pt-0.5"
          >
            {formatTime(entry.created_at)}
          </time>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-sm break-words">{entry.summary}</p>
            <p className="text-xs text-muted-foreground">
              {entry.actor_email ?? "System"}
            </p>
          </div>
          <span
            className={cn(
              "self-start shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold",
              CATEGORY_STYLES[entry.category] ?? "bg-muted text-muted-foreground",
            )}
          >
            {AUDIT_CATEGORY_LABELS[entry.category]}
          </span>
        </li>
      ))}
    </ol>
  );
}
