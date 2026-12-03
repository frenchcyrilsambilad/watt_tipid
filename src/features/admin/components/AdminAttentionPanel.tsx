"use client";

import Link from "next/link";
import { ArrowRight, CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { SupportSummary } from "../types/support.types";
import { SystemOverview, SystemSettings } from "../types/system.types";

export type AttentionTone = "critical" | "warning" | "info";

export interface AttentionItem {
  id: string;
  tone: AttentionTone;
  title: string;
  detail: string;
  href: string;
  action: string;
}

const BACKUP_WARNING_DAYS = 30;
const TONE_ORDER: Record<AttentionTone, number> = { critical: 0, warning: 1, info: 2 };

const TONE_STYLES: Record<AttentionTone, { row: string; icon: typeof Info }> = {
  critical: { row: "border-destructive/30 bg-destructive/5 text-destructive", icon: CircleAlert },
  warning: {
    row: "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200",
    icon: TriangleAlert,
  },
  info: { row: "border-sky-500/25 bg-sky-500/10 text-sky-800 dark:text-sky-200", icon: Info },
};

const daysSince = (isoDate: string) => {
  const then = new Date(`${isoDate}T00:00:00`).getTime();
  return Math.floor((Date.now() - then) / 86_400_000);
};

/** Everything an admin should look at, most urgent first */
export function buildAttentionItems(
  settings: SystemSettings | undefined,
  overview: SystemOverview | undefined,
  support: SupportSummary | undefined,
): AttentionItem[] {
  const items: AttentionItem[] = [];

  overview?.services
    .filter((service) => !service.reachable)
    .forEach((service) =>
      items.push({
        id: `service-${service.name}`,
        tone: "critical",
        title: `${service.name} isn't answering`,
        detail: service.detail,
        href: "/admin/system?tab=status",
        action: "Check status",
      }),
    );

  const gemini = overview?.integrations.find((i) => i.name === "Gemini AI");
  if (gemini && !gemini.configured) {
    items.push({
      id: "gemini",
      tone: "critical",
      title: "AI has no Gemini key",
      detail: "WattBot and AI saving tips can't work until a key is set on the server.",
      href: "/admin/system?tab=status",
      action: "Check status",
    });
  }

  if (settings?.maintenance_mode) {
    items.push({
      id: "maintenance",
      tone: "warning",
      title: "Maintenance mode is on",
      detail: "Households can't use WattTipid until you turn it off.",
      href: "/admin/system",
      action: "Open settings",
    });
  }

  if (settings && !settings.ai_features_enabled) {
    items.push({
      id: "ai-off",
      tone: "warning",
      title: "AI features are turned off",
      detail: "Households can't chat with WattBot or generate saving tips.",
      href: "/admin/system",
      action: "Open settings",
    });
  }

  if (overview) {
    const lastBackup = overview.backup.last_backup_on;
    if (!lastBackup) {
      items.push({
        id: "backup-none",
        tone: "warning",
        title: "No backup recorded yet",
        detail: "Atlas free clusters don't back up automatically. Take one with mongodump and record it.",
        href: "/admin/system?tab=status",
        action: "Record a backup",
      });
    } else if (daysSince(lastBackup) > BACKUP_WARNING_DAYS) {
      items.push({
        id: "backup-old",
        tone: "warning",
        title: `Last backup was ${daysSince(lastBackup)} days ago`,
        detail: `Take a new one; we suggest at least every ${BACKUP_WARNING_DAYS} days.`,
        href: "/admin/system?tab=status",
        action: "Record a backup",
      });
    }
  }

  const waiting = (support?.by_status.open ?? 0) + (support?.by_status.in_progress ?? 0);
  if (waiting > 0) {
    items.push({
      id: "support",
      tone: "info",
      title: `${waiting} household request${waiting === 1 ? "" : "s"} waiting`,
      detail: `${support?.by_status.open ?? 0} open, ${support?.by_status.in_progress ?? 0} in progress.`,
      href: "/admin/support",
      action: "Answer them",
    });
  }

  if (settings && !settings.registration_open) {
    items.push({
      id: "signups-closed",
      tone: "info",
      title: "New sign-ups are closed",
      detail: "Existing households can still sign in.",
      href: "/admin/system",
      action: "Open settings",
    });
  }

  return items.sort((a, b) => TONE_ORDER[a.tone] - TONE_ORDER[b.tone]);
}

interface AdminAttentionPanelProps {
  items: AttentionItem[];
  isLoading: boolean;
  isIncomplete?: boolean;
}

export function AdminAttentionPanel({ items, isLoading, isIncomplete = false }: Readonly<AdminAttentionPanelProps>) {
  if (isLoading) return null;

  if (items.length === 0) {
    // Missing status data must never be presented as a healthy system.
    if (isIncomplete) return null;
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-5 py-4 text-emerald-800 dark:text-emerald-200">
        <CircleCheck className="h-5 w-5 shrink-0" />
        <p className="text-sm">
          <span className="font-semibold">All clear.</span> Services are running and nothing is
          waiting for you.
        </p>
      </div>
    );
  }

  return (
    <section aria-labelledby="attention-heading" className="space-y-2">
      <h2 id="attention-heading" className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
        Needs attention
      </h2>
      <ul className="space-y-2">
        {items.map((item) => {
          const style = TONE_STYLES[item.tone];
          const Icon = style.icon;
          return (
            <li key={item.id}>
              <Link
                href={item.href}
                className={cn(
                  "group flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 rounded-xl border px-4 py-3 transition-colors hover:brightness-95",
                  style.row,
                )}
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <Icon className="h-5 w-5 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{item.title}</p>
                    <p className="text-sm opacity-90 break-words">{item.detail}</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 self-end sm:self-center text-sm font-semibold whitespace-nowrap">
                  {item.action}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
