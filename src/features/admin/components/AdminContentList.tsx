"use client";

import { Eye, EyeOff, FileText, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ContentType } from "@/features/content/types/types";
import { CONTENT_TYPE_LABELS } from "../constants/constants";
import { AdminContentItem } from "../types/content.types";

interface AdminContentListProps {
  type: ContentType;
  items: AdminContentItem[];
  onEdit: (item: AdminContentItem) => void;
  onTogglePublished: (item: AdminContentItem) => void;
  onDelete: (item: AdminContentItem) => void;
}

type Visibility = "draft" | "live" | "scheduled" | "ended";

const VISIBILITY: Record<Visibility, { label: string; className: string }> = {
  draft: { label: "Draft", className: "bg-muted text-muted-foreground" },
  live: {
    label: "Published",
    className: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  scheduled: {
    label: "Scheduled",
    className: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
  },
  ended: {
    label: "Ended",
    className: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  },
};

const TONE_LABELS = { info: "Information", success: "Good news", warning: "Warning" };

const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

const getVisibility = (item: AdminContentItem): Visibility => {
  if (!item.is_published) return "draft";
  const now = Date.now();
  if (item.starts_at && new Date(item.starts_at).getTime() > now) return "scheduled";
  if (item.ends_at && new Date(item.ends_at).getTime() <= now) return "ended";
  return "live";
};

const describeSchedule = (item: AdminContentItem): string | null => {
  if (!item.starts_at && !item.ends_at) return null;
  if (item.starts_at && item.ends_at) {
    return `${formatDateTime(item.starts_at)} – ${formatDateTime(item.ends_at)}`;
  }
  if (item.starts_at) return `From ${formatDateTime(item.starts_at)}`;
  return `Until ${formatDateTime(item.ends_at as string)}`;
};

export function AdminContentList({
  type,
  items,
  onEdit,
  onTogglePublished,
  onDelete,
}: Readonly<AdminContentListProps>) {
  const labels = CONTENT_TYPE_LABELS[type];

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-border shadow-xs bg-card px-6 py-12 text-center">
        <div className="flex flex-col items-center gap-2">
          <FileText className="h-10 w-10 text-muted-foreground/50" />
          <span className="text-sm font-semibold text-foreground uppercase tracking-wider">
            No {labels.plural.toLowerCase()} yet
          </span>
          <span className="text-xs text-muted-foreground">
            Add one, then publish it when it&apos;s ready for households.
          </span>
        </div>
      </div>
    );
  }

  return (
    <ul className="rounded-2xl border border-border shadow-xs bg-card divide-y divide-border/60">
      {items.map((item) => {
        const visibility = VISIBILITY[getVisibility(item)];
        const schedule = type === "announcement" ? describeSchedule(item) : null;

        return (
          <li
            key={item.id}
            className={cn(
              "flex flex-col sm:flex-row sm:items-start gap-3 p-4 sm:p-5",
              !item.is_published && "bg-muted/20",
            )}
          >
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    "inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold",
                    visibility.className,
                  )}
                >
                  {visibility.label}
                </span>
                {item.category && (
                  <span className="text-xs font-medium text-muted-foreground">
                    {item.category}
                  </span>
                )}
                {type === "announcement" && item.tone && (
                  <span className="text-xs font-medium text-muted-foreground">
                    {TONE_LABELS[item.tone]} banner
                  </span>
                )}
                <span className="text-xs text-muted-foreground tabular-nums">
                  Order {item.sort_order}
                </span>
              </div>
              <p className="font-semibold leading-snug break-words">{item.title}</p>
              <p className="text-sm text-muted-foreground line-clamp-2 break-words">
                {item.body}
              </p>
              {schedule && (
                <p className="text-xs text-muted-foreground">{schedule}</p>
              )}
            </div>

            <div className="flex items-center gap-1 self-end sm:self-start shrink-0">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onTogglePublished(item)}
                className="h-8 gap-1.5 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
                aria-label={`${item.is_published ? "Unpublish" : "Publish"} ${item.title}`}
              >
                {item.is_published ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
                <span className="text-xs font-semibold">
                  {item.is_published ? "Unpublish" : "Publish"}
                </span>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onEdit(item)}
                className="h-8 w-8 p-0 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
                title="Edit"
                aria-label={`Edit ${item.title}`}
              >
                <Pencil className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onDelete(item)}
                className="h-8 w-8 p-0 rounded-lg text-muted-foreground hover:text-destructive cursor-pointer"
                title="Delete"
                aria-label={`Delete ${item.title}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
